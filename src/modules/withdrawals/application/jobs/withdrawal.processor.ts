import { Process, Processor } from '@nestjs/bull';
import { Inject, Logger } from '@nestjs/common';
import { Job } from 'bull';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service';
import {
  IPaymentGateway,
  PAYMENT_GATEWAY_TOKEN,
} from '../../../../shared/gateways/payment/payment-gateway.interface';

interface WithdrawalJobPayload {
  transactionId: string;
}

@Processor('withdrawal-queue')
export class WithdrawalProcessor {
  private readonly logger = new Logger(WithdrawalProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_GATEWAY_TOKEN)
    private readonly paymentGateway: IPaymentGateway,
  ) {}

  @Process('process-withdrawal')
  async handleProcessWithdrawal(job: Job<WithdrawalJobPayload>) {
    const { transactionId } = job.data;
    this.logger.log(
      `Iniciando processamento do saque para a transação: ${transactionId}`,
    );

    const transaction = await this.prisma.transaction.findUnique({
      where: { id: transactionId },
    });

    if (!transaction) {
      this.logger.error(`Transação de saque ${transactionId} não encontrada.`);
      return;
    }

    const metadata = transaction.metadata as any;
    if (metadata?.status !== 'PENDING_APPROVAL') {
      this.logger.warn(
        `Saque ${transactionId} não está pendente. Status atual: ${metadata?.status}. Ignorando.`,
      );
      return;
    }

    const payoutResult = await this.paymentGateway.createPixPayout({
      amount: transaction.amount.toNumber(),
      pixKey: metadata.pixKey,
      pixKeyType: metadata.pixKeyType,
      description: `Saque Golden Tiger - Transação ${transaction.id}`,
    });

    let newStatus: string;
    if (payoutResult.status === 'SUCCESS') {
      newStatus = 'COMPLETED';
      this.logger.log(
        `Saque ${transactionId} processado com sucesso. Gateway ID: ${payoutResult.payoutId}`,
      );
    } else if (payoutResult.status === 'PENDING') {
      newStatus = 'PROCESSING_BY_GATEWAY';
      this.logger.log(
        `Saque ${transactionId} está sendo processado pelo gateway. Gateway ID: ${payoutResult.payoutId}`,
      );
    } else {
      newStatus = 'FAILED';
      this.logger.error(
        `Falha ao processar saque ${transactionId}. Motivo: ${JSON.stringify(payoutResult.gatewayResponse)}`,
      );
    }

    // Atualiza a transação original com o resultado do pagamento
    await this.prisma.transaction.update({
      where: { id: transactionId },
      data: {
        metadata: {
          ...metadata,
          status: newStatus,
          gatewayPayoutId: payoutResult.payoutId,
          gatewayResponse: payoutResult.gatewayResponse,
          processedAt: new Date().toISOString(),
        },
      },
    });
  }
}
