import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service';
import { TransactionType } from '@prisma/client';
import {
  ListMyDepositsQueryDto,
  ListMyDepositsResponseDto,
} from '../../presentation/http/dtos/list-my-deposits.dto';

@Injectable()
export class ListMyDepositsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    userId: string,
    query: ListMyDepositsQueryDto,
  ): Promise<ListMyDepositsResponseDto> {
    const { page = 1, limit = 10 } = query;

    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!wallet) {
      throw new NotFoundException('Carteira do usuário não encontrada.');
    }

    const where = {
      walletId: wallet.id,
      type: TransactionType.DEPOSIT,
    };

    const [transactions, total] = await this.prisma.$transaction([
      this.prisma.transaction.findMany({
        where,
        orderBy: {
          createdAt: 'desc',
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.transaction.count({ where }),
    ]);

    const data = transactions.map((tx) => {
      const metadata = tx.metadata as any;
      return {
        id: tx.id,
        amount: tx.amount.toFixed(2),
        status: metadata?.status || 'UNKNOWN',
        createdAt: tx.createdAt,
      };
    });

    return {
      data,
      total,
      page,
      limit,
    };
  }
}