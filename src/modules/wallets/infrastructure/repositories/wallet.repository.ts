import { Injectable } from '@nestjs/common';
import { ActiveBonus, Prisma, TransactionType, Wallet } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service';
import { IWalletRepository } from '../../domain/repositories/wallet.repository.interface';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class PrismaWalletRepository implements IWalletRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Renomeado para corresponder ao contrato da interface IWalletRepository
  findByUserId(userId: string): Promise<Wallet | null> {
    return this.prisma.wallet.findUnique({
      where: { userId },
    });
  }

  update(id: string, data: Prisma.WalletUpdateInput): Promise<Wallet> {
    return this.prisma.wallet.update({
      where: { id },
      data,
    });
  }

  async getSummary(walletId: string): Promise<{
    deposits: Decimal;
    withdrawals: Decimal;
    bets: Decimal;
    wins: Decimal;
  }> {
    const aggregates = await this.prisma.transaction.groupBy({
      by: ['type'],
      where: { walletId },
      _sum: {
        amount: true,
      },
    });
    // Usar um Map para uma abordagem mais funcional e escalável
    const summaryMap = new Map<TransactionType, Decimal>();
    for (const agg of aggregates) {
      summaryMap.set(agg.type, agg._sum.amount || new Decimal(0));
    }
    return {
      deposits: summaryMap.get(TransactionType.DEPOSIT) || new Decimal(0),
      withdrawals: summaryMap.get(TransactionType.WITHDRAWAL) || new Decimal(0),
      bets: summaryMap.get(TransactionType.BET) || new Decimal(0),
      wins: summaryMap.get(TransactionType.WIN) || new Decimal(0),
    };
  }

  findActiveBonusByWalletId(walletId: string): Promise<ActiveBonus | null> {
    return this.prisma.activeBonus.findUnique({
      where: { walletId, status: 'ACTIVE' },
    });
  }
}
