import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { Prisma, TransactionType } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';

@Injectable()
export class TrackBonusWagerUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    tx: Prisma.TransactionClient, // Recebe o cliente de transação para garantir atomicidade
    walletId: string,
    betAmount: Decimal,
  ): Promise<void> {
    const activeBonus = await tx.activeBonus.findUnique({
      where: { walletId, status: 'ACTIVE' },
    });

    // Se não há bônus ativo, não há nada a fazer.
    if (!activeBonus) {
      return;
    }

    const newWageredAmount = activeBonus.wageredAmount.add(betAmount);

    // Verifica se o rollover foi concluído
    if (newWageredAmount.gte(activeBonus.wagerRequirement)) {
      // Rollover completo!
      const wallet = await tx.wallet.findUnique({ where: { id: walletId } });

      if (!wallet) {
        // Este deve ser um estado impossível, já que um bônus ativo deve pertencer a uma carteira existente.
        // Lançar um erro de servidor ajuda a identificar problemas de integridade de dados.
        throw new InternalServerErrorException(
          `Carteira com ID ${walletId} não encontrada durante a conclusão do bônus.`,
        );
      }

      // 1. Transfere o saldo de bônus para o saldo real
      await tx.wallet.update({
        where: { id: walletId },
        data: {
          realBalance: { increment: wallet.bonusBalance },
          bonusBalance: 0, // Zera o saldo de bônus
        },
      });

      // 2. Marca o bônus como COMPLETED
      await tx.activeBonus.update({
        where: { id: activeBonus.id },
        data: {
          status: 'COMPLETED',
          wageredAmount: newWageredAmount,
          completedAt: new Date(),
        },
      });

      // 3. (Recomendado) Registrar uma transação para a conversão do bônus para fins de auditoria.
      if (wallet.bonusBalance.gt(0)) {
        await tx.transaction.create({
          data: {
            walletId: wallet.id,
            type: TransactionType.BONUS_CONVERSION, // Usa o tipo específico para clareza e auditoria
            amount: wallet.bonusBalance,
            description: `Conversão de saldo de bônus para saldo real. Rollover ID: ${activeBonus.id}`,
          },
        });
      }
    } else {
      // Apenas atualiza o progresso do rollover
      await tx.activeBonus.update({
        where: { id: activeBonus.id },
        data: {
          wageredAmount: newWageredAmount,
        },
      });
    }
  }
}
