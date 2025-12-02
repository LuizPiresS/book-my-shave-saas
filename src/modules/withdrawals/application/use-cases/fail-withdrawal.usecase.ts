import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service';

interface FailWithdrawalInput {
  gatewayChargeId: string;
  reason?: string;
  gatewayResponse?: any;
}

@Injectable()
export class FailWithdrawalUseCase {
  private readonly logger = new Logger(FailWithdrawalUseCase.name);

  constructor(private readonly prisma: PrismaService) {}

  async execute(input: FailWithdrawalInput): Promise<void> {
    const { gatewayChargeId, reason, gatewayResponse } = input;

    await this.prisma.$transaction(async (tx) => {
      const transaction = await tx.transaction.findUnique({
        where: { gatewayChargeId },
      });

      if (!transaction) {
        this.logger.warn(
          `Saque com gatewayChargeId ${gatewayChargeId} não encontrado.`,
        );
        throw new NotFoundException('Transação de saque não encontrada.');
      }

      const metadata = transaction.metadata as any;
      if (metadata?.status === 'COMPLETED' || metadata?.status === 'FAILED') {
        this.logger.log(
          `Saque ${transaction.id} já finalizado. Ignorando webhook de falha.`,
        );
        return;
      }

      // Devolve o dinheiro do saldo bloqueado de volta para o saldo real.
      await tx.wallet.update({
        where: { id: transaction.walletId },
        data: {
          realBalance: { increment: transaction.amount },
          withdrawalLockedBalance: { decrement: transaction.amount },
        },
      });

      // Atualiza a transação para 'FAILED'.
      await tx.transaction.update({
        where: { id: transaction.id },
        data: {
          metadata: {
            ...((metadata as object) || {}),
            status: 'FAILED',
            failureReason: reason,
            gatewayResponse,
            failedAt: new Date().toISOString(),
          },
        },
      });

      this.logger.error(
        `Saque ${transaction.id} (Gateway: ${gatewayChargeId}) falhou. Motivo: ${
          reason || 'Não especificado'
        }. Saldo devolvido ao usuário.`,
      );
    });
  }
}