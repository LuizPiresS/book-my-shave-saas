import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service';

interface CompleteWithdrawalInput {
  gatewayChargeId: string;
}

@Injectable()
export class CompleteWithdrawalUseCase {
  private readonly logger = new Logger(CompleteWithdrawalUseCase.name);

  constructor(private readonly prisma: PrismaService) {}

  async execute(input: CompleteWithdrawalInput): Promise<void> {
    const { gatewayChargeId } = input;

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
          `Saque ${transaction.id} já finalizado. Ignorando webhook.`,
        );
        return;
      }

      // Atualiza o status da transação para 'COMPLETED'.
      await tx.transaction.update({
        where: { id: transaction.id },
        data: {
          metadata: {
            ...((metadata as object) || {}),
            status: 'COMPLETED',
            completedAt: new Date().toISOString(),
          },
        },
      });

      // Efetivamente remove o valor do saldo bloqueado.
      await tx.wallet.update({
        where: { id: transaction.walletId },
        data: {
          withdrawalLockedBalance: {
            decrement: transaction.amount,
          },
        },
      });

      this.logger.log(
        `Saque ${transaction.id} (Gateway: ${gatewayChargeId}) completado com sucesso.`,
      );
    });
  }
}