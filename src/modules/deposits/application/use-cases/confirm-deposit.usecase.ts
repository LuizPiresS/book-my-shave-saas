import {
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

interface ConfirmDepositInput {
  gatewayChargeId: string;
  amount: number;
}

@Injectable()
export class ConfirmDepositUseCase {
  private readonly logger = new Logger(ConfirmDepositUseCase.name);

  constructor(private readonly prisma: PrismaService) {}

  async execute({
    gatewayChargeId,
    amount,
  }: ConfirmDepositInput): Promise<void> {
    this.logger.log(
      `Iniciando confirmação de depósito para chargeId: ${gatewayChargeId}`,
    );

    await this.prisma.$transaction(async (tx) => {
      // 1. Encontra a transação original pelo ID da cobrança do gateway.
      const transaction = await tx.transaction.findUnique({
        where: { gatewayChargeId },
      });

      if (!transaction) {
        throw new NotFoundException(
          `Transação com chargeId ${gatewayChargeId} não encontrada.`,
        );
      }

      // 2. Garante que a transação ainda está pendente para evitar processamento duplicado.
      const currentStatus = (transaction.metadata as any)?.status;
      if (currentStatus !== 'PENDING') {
        this.logger.warn(
          `Transação ${transaction.id} já foi processada. Status atual: ${currentStatus}.`,
        );
        return; // Encerra a execução silenciosamente.
      }

      // 3. Credita o saldo na carteira do usuário.
      await tx.wallet.update({
        where: { id: transaction.walletId },
        data: { realBalance: { increment: new Decimal(amount) } },
      });

      // 4. Atualiza a transação para o status 'COMPLETED'.
      await tx.transaction.update({
        where: { id: transaction.id },
        data: { metadata: { ...(transaction.metadata as any), status: 'COMPLETED' } },
      });

      this.logger.log(
        `Depósito para chargeId: ${gatewayChargeId} confirmado com sucesso.`,
      );
    });
  }
}