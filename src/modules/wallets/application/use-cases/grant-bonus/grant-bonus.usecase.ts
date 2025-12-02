import { Injectable, NotFoundException } from '@nestjs/common';
import { TransactionType, Wallet } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import { GrantBonusDto } from '../../../presentation/http/dtos/grant-bonus.dto';
import { WalletDto } from '../../../presentation/http/dtos/wallet.dto';

@Injectable()
export class GrantBonusUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(grantBonusDto: GrantBonusDto): Promise<WalletDto> {
    const { userId, amount } = grantBonusDto;
    const bonusAmount = new Decimal(amount);

    const updatedWallet = await this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({ where: { userId } });

      if (!wallet) {
        throw new NotFoundException('Carteira não encontrada para o usuário.');
      }

      const newWalletState = await tx.wallet.update({
        where: { id: wallet.id },
        data: { bonusBalance: { increment: bonusAmount } },
      });

      await tx.transaction.create({
        data: {
          walletId: wallet.id,
          type: TransactionType.BONUS,
          amount: bonusAmount,
          description: `Bônus de ${bonusAmount.toFixed(2)} concedido.`,
        },
      });

      return newWalletState;
    });

    return WalletDto.fromEntity(updatedWallet);
  }
}
