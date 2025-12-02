import { Process, Processor } from '@nestjs/bull';
import { Inject, Logger, UnprocessableEntityException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bull';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service';
import {
  IPaymentGateway,
  PAYMENT_GATEWAY_TOKEN,
  PayoutResponseDto,
} from '../../../../shared/gateways/payment/payment-gateway.interface';
import { Prisma, Transaction, Wallet } from '@prisma/client';

// Define um tipo mais completo para a transação, garantindo que a carteira está incluída.
type TransactionWithWallet = Transaction & { wallet: Wallet };

// Define a estrutura de dados esperada no job da fila.
interface WithdrawalJobData {
  transactionId: string;
}

/**
 * Processador da fila de saques ('withdrawal-queue').
 * Responsável por pegar uma solicitação de saque, contatar o gateway de pagamento
 * e atualizar o status da transação e o saldo do usuário com base no resultado.
 * Esta abordagem garante que a operação de pagamento seja assíncrona e resiliente.
 */
@Processor('withdrawal-queue')
export class WithdrawalProcessor {
  private readonly logger = new Logger(WithdrawalProcessor.name);
  private readonly authorizationMode: 'AUTOMATIC' | 'MANUAL';

  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_GATEWAY_TOKEN)
    private readonly paymentGateway: IPaymentGateway,
    private readonly configService: ConfigService,
  ) {
    // Lê o modo de autorização do .env. O padrão é 'MANUAL' por segurança.
    this.authorizationMode = this.configService.get(
      'WITHDRAWAL_AUTHORIZATION_MODE',
      'MANUAL',
    );

    if (this.authorizationMode === 'AUTOMATIC') {
      this.logger.warn(
        'O modo de autorização de saque está configurado como AUTOMÁTICO. Os saques serão processados sem a verificação do webhook de autorização.',
      );
    }
  }

  /**
   * Método principal que processa cada job da fila 'withdrawal-queue'.
   * Orquestra a busca da transação, a chamada ao gateway e a atualização final.
   */
  @Process('process-withdrawal')
  async handleProcessWithdrawal(job: Job<WithdrawalJobData>): Promise<void> {
    const { transactionId } = job.data;
    this.logger.log(
      `Iniciando processamento do saque para a transação: ${transactionId}`,
    );

    try {
      // 1. Busca e valida a transação.
      const transaction = await this.findAndValidateTransaction(transactionId);

      // 2. Chama o gateway de pagamento para efetuar o PIX.
      const payoutResponse = await this.paymentGateway.createPixPayout({
        amount: transaction.amount.toNumber(),
        pixKey: transaction.wallet.pixKey!, // Adiciona '!' pois a validação já foi feita.
        pixKeyType: transaction.wallet.pixKeyType!, // Adiciona '!' pois a validação já foi feita.
        description: `Saque Golden Tiger 777 - Transação ${transaction.id}`,
      });

      // 3. Processa o resultado (sucesso ou falha) dentro de uma transação de banco de dados.
      await this.processPayoutResult(transaction, payoutResponse);
    } catch (error) {
      this.logger.error(
        `Erro ao processar o saque ${transactionId}: ${error.message}`,
        error.stack,
      );
      // Re-lança o erro para que o Bull possa tentar reprocessar o job,
      // conforme as configurações de retentativa da fila.
      throw error;
    }
  }

  /**
   * Busca uma transação no banco de dados e realiza validações essenciais.
   * @returns A entidade da transação com a carteira inclusa.
   * @throws {UnprocessableEntityException} Se a transação não for encontrada ou não estiver no estado correto.
   */
  private async findAndValidateTransaction(
    transactionId: string,
  ): Promise<TransactionWithWallet> {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id: transactionId },
      include: { wallet: true },
    });

    if (!transaction || !transaction.wallet) {
      throw new UnprocessableEntityException(
        `Transação ou carteira não encontrada para o ID: ${transactionId}`,
      );
    }

    // Adiciona validação para a chave PIX, garantindo que não são nulas.
    // Isso ajuda o TypeScript a inferir os tipos corretos e previne erros.
    if (!transaction.wallet.pixKey || !transaction.wallet.pixKeyType) {
      this.logger.error(
        `A carteira ${transaction.wallet.id} associada à transação ${transactionId} não possui uma chave PIX configurada.`,
      );
      // Este job não pode ser processado, então lançamos uma exceção para movê-lo para a fila de falhas.
      throw new UnprocessableEntityException(
        'Dados de PIX ausentes na carteira para processar o saque.',
      );
    }

    // Evita reprocessar um job que já foi finalizado ou falhou.
    if ((transaction.metadata as any)?.status !== 'PROCESSING') {
      this.logger.warn(
        `Transação ${transactionId} não está no estado 'PROCESSING'. Abortando.`,
      );
      // Lança uma exceção para que o job seja marcado como falho imediatamente, sem retentativas.
      throw new UnprocessableEntityException(
        'A transação não está em estado de processamento.',
      );
    }

    return transaction as TransactionWithWallet;
  }

  /**
   * Executa a lógica de atualização no banco de dados com base na resposta do gateway.
   */
  private async processPayoutResult(
    transaction: TransactionWithWallet,
    payoutResponse: PayoutResponseDto,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      // Verifica se a solicitação de saque foi aceita pelo gateway
      if (
        payoutResponse.status === 'PENDING' ||
        payoutResponse.status === 'SUCCESS'
      ) {
        // Se o modo for AUTOMÁTICO, aguardamos a confirmação final via webhook.
        if (this.authorizationMode === 'AUTOMATIC') {
          await this.handlePendingConfirmation(tx, transaction, payoutResponse);
        } else {
          // Se o modo for MANUAL, aguardamos o webhook de autorização.
          await this.handlePendingAuthorization(
            tx,
            transaction,
            payoutResponse,
          );
        }
      } else {
        // Se a criação do saque falhou no gateway, revertemos os fundos.
        await this.handleFailedPayout(tx, transaction, payoutResponse);
      }
    });
  }

  /**
   * Lida com o caso de uma transferência que foi criada e agora aguarda autorização via webhook.
   * Usado quando WITHDRAWAL_AUTHORIZATION_MODE = 'MANUAL'.
   */
  private async handlePendingAuthorization(
    tx: Prisma.TransactionClient,
    transaction: TransactionWithWallet,
    payoutResponse: PayoutResponseDto,
  ): Promise<void> {
    this.logger.log(
      `Transferência para o saque ${transaction.id} criada com sucesso no gateway. PayoutID: ${payoutResponse.payoutId}. Aguardando autorização via webhook.`,
    );

    const baseMetadata =
      typeof transaction.metadata === 'object' &&
      transaction.metadata !== null &&
      !Array.isArray(transaction.metadata)
        ? transaction.metadata
        : {};

    // Apenas atualiza a transação com o ID do gateway e o novo status.
    // O saldo do usuário NÃO é alterado aqui.
    await tx.transaction.update({
      where: { id: transaction.id },
      data: {
        gatewayChargeId: payoutResponse.payoutId,
        metadata: {
          ...baseMetadata,
          status: 'AWAITING_AUTHORIZATION', // Novo status
          gatewayResponse: payoutResponse.gatewayResponse,
        },
      },
    });
  }

  /**
   * Lida com o caso de uma transferência que foi criada e agora aguarda a confirmação final do gateway.
   * Usado quando WITHDRAWAL_AUTHORIZATION_MODE = 'AUTOMATIC'.
   */
  private async handlePendingConfirmation(
    tx: Prisma.TransactionClient,
    transaction: TransactionWithWallet,
    payoutResponse: PayoutResponseDto,
  ): Promise<void> {
    this.logger.log(
      `Transferência para o saque ${transaction.id} criada com sucesso no gateway. PayoutID: ${payoutResponse.payoutId}. Aguardando confirmação final via webhook.`,
    );

    const baseMetadata =
      typeof transaction.metadata === 'object' &&
      transaction.metadata !== null &&
      !Array.isArray(transaction.metadata)
        ? transaction.metadata
        : {};

    // Apenas atualiza a transação com o ID do gateway e o novo status.
    // O saldo do usuário NÃO é alterado aqui.
    await tx.transaction.update({
      where: { id: transaction.id },
      data: {
        gatewayChargeId: payoutResponse.payoutId,
        metadata: {
          ...baseMetadata,
          status: 'AWAITING_CONFIRMATION', // Novo status para o modo automático
          gatewayResponse: payoutResponse.gatewayResponse,
        },
      },
    });
  }

  /**
   * Lida com o caso de falha: atualiza a transação e devolve o saldo ao jogador.
   */
  private async handleFailedPayout(
    tx: Prisma.TransactionClient,
    transaction: TransactionWithWallet,
    payoutResponse: PayoutResponseDto,
  ): Promise<void> {
    this.logger.error(
      `Saque ${transaction.id} falhou no gateway. Devolvendo saldo para o usuário.`,
    );

    // Garante que os metadados existentes sejam um objeto antes de fazer o spread.
    const baseMetadata =
      typeof transaction.metadata === 'object' &&
      transaction.metadata !== null &&
      !Array.isArray(transaction.metadata)
        ? transaction.metadata
        : {};

    // Atualiza a transação para 'FAILED'.
    await tx.transaction.update({
      where: { id: transaction.id },
      data: {
        metadata: {
          ...baseMetadata,
          status: 'FAILED',
          gatewayResponse: payoutResponse.gatewayResponse,
        },
      },
    });

    // Devolve o dinheiro do saldo bloqueado de volta para o saldo real.
    await tx.wallet.update({
      where: { id: transaction.walletId },
      data: {
        realBalance: { increment: transaction.amount },
        withdrawalLockedBalance: { decrement: transaction.amount },
      },
    });
  }
}
