import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service';

export interface AuthorizeWithdrawalInput {
  payload: any;
  token: string;
}

export interface AuthorizeWithdrawalOutput {
  status: 'APPROVED' | 'REFUSED';
  refuseReason?: string;
}

@Injectable()
export class AuthorizeWithdrawalUseCase {
  private readonly logger = new Logger(AuthorizeWithdrawalUseCase.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async execute(
    input: AuthorizeWithdrawalInput,
  ): Promise<AuthorizeWithdrawalOutput> {
    // 1. Validar o token de autenticação do webhook.
    const expectedToken = this.configService.getOrThrow<string>(
      'ASAAS_WEBHOOK_SECRET', // Reutilizamos o mesmo token secreto.
    );
    if (input.token !== expectedToken) {
      this.logger.warn(
        `Tentativa de autorização de saque com token inválido: ${input.token}`,
      );
      throw new ForbiddenException(
        'Token de autenticação do webhook inválido.',
      );
    }

    // 2. Extrair o ID da transferência do payload.
    const transferId = input.payload?.transfer?.id;
    if (!transferId) {
      this.logger.error(
        'Payload de autorização de saque recebido sem ID de transferência.',
        input.payload,
      );
      return {
        status: 'REFUSED',
        refuseReason: 'Payload inválido, ID da transferência não encontrado.',
      };
    }

    // 3. Buscar a transação em nosso banco de dados.
    const transaction = await this.prisma.transaction.findUnique({
      where: { gatewayChargeId: transferId },
    });

    if (!transaction) {
      this.logger.warn(
        `Transferência com ID ${transferId} não encontrada em nosso sistema.`,
      );
      return {
        status: 'REFUSED',
        refuseReason: 'Transferência não encontrada no nosso banco de dados.',
      };
    }

    // 4. Verificar se a transação está no estado correto.
    let metadata = transaction.metadata as any;

    // --- INÍCIO DA CORREÇÃO DE RACE CONDITION ---
    // O webhook do Asaas pode chegar antes que nosso WithdrawalProcessor
    // termine de atualizar o status. Se encontrarmos 'PROCESSING', iniciamos um polling.
    if (metadata?.status === 'PROCESSING') {
      this.logger.log(
        `[Race Condition] Status da transferência ${transferId} ainda é 'PROCESSING'. Iniciando polling...`,
      );

      const maxRetries = 5;
      const retryDelay = 1000; // 1 segundo

      for (let i = 0; i < maxRetries; i++) {
        await new Promise((resolve) => setTimeout(resolve, retryDelay));

        const refreshedTransaction = await this.prisma.transaction.findUnique({
          where: { gatewayChargeId: transferId },
        });

        if (!refreshedTransaction) {
          this.logger.error(
            `A transação ${transferId} desapareceu durante o polling.`,
          );
          return {
            status: 'REFUSED',
            refuseReason: 'Erro interno ao re-verificar a transação.',
          };
        }

        metadata = refreshedTransaction.metadata as any;

        if (metadata?.status === 'AWAITING_AUTHORIZATION') {
          this.logger.log(
            `[Race Condition] Status atualizado para 'AWAITING_AUTHORIZATION' na tentativa ${i + 1}.`,
          );
          break; // Sai do loop se o status estiver correto
        }
      }
    }
    // --- FIM DA CORREÇÃO DE RACE CONDITION ---

    if (metadata?.status !== 'AWAITING_AUTHORIZATION') {
      this.logger.warn(
        `Transferência ${transferId} não está aguardando autorização após polling. Status final: ${metadata?.status}`,
      );
      return { status: 'REFUSED', refuseReason: 'Status inválido.' };
    }

    // 5. Se tudo estiver correto, aprova a transferência.
    this.logger.log(`Aprovando transferência ${transferId}.`);
    return { status: 'APPROVED' };
  }
}
