import { Injectable } from '@nestjs/common';
import { TransactionType } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import { DashboardStatsDto } from '../../../presentation/http/dtos/dashboard-stats.dto';

@Injectable()
export class GetDashboardStatsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(): Promise<DashboardStatsDto> {
    const totalPlayers = await this.prisma.user.count({
      where: {
        roles: {
          some: {
            name: 'CLIENT',
          },
        },
      },
    });

    const transactionsSummary = await this.prisma.transaction.groupBy({
      by: ['type'],
      _sum: {
        amount: true,
      },
    });

    const getSumForType = (type: TransactionType): Decimal => {
      const summary = transactionsSummary.find((t) => t.type === type);
      return summary?._sum?.amount ?? new Decimal(0);
    };

    const totalDeposits = getSumForType(TransactionType.DEPOSIT);
    const totalWithdrawals = getSumForType(TransactionType.WITHDRAWAL);
    const totalBets = getSumForType(TransactionType.BET);
    const totalWins = getSumForType(TransactionType.WIN);

    const netCashFlow = totalDeposits.sub(totalWithdrawals);
    const grossGamingRevenue = totalBets.sub(totalWins);

    return {
      totalPlayers,
      totalDeposits: totalDeposits.toFixed(2),
      totalWithdrawals: totalWithdrawals.toFixed(2),
      netCashFlow: netCashFlow.toFixed(2),
      totalWagered: totalBets.toFixed(2),
      totalWins: totalWins.toFixed(2),
      grossGamingRevenue: grossGamingRevenue.toFixed(2),
    };
  }
}
