import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  IWalletRepository,
  WALLET_REPOSITORY_TOKEN,
} from '../../../domain/repositories/wallet.repository.interface';
import { WalletSummaryDto } from '../../../presentation/http/dtos/wallet-summary.dto';

@Injectable()
export class GetUserWalletSummaryUseCase {
  constructor(
    @Inject(WALLET_REPOSITORY_TOKEN)
    private readonly walletRepository: IWalletRepository,
  ) {}

  async execute(userId: string): Promise<WalletSummaryDto> {
    // 1. Find the wallet for the user
    // Corrigido para usar o nome do método definido na interface IWalletRepository.
    const wallet = await this.walletRepository.findByUserId(userId);

    if (!wallet) {
      throw new NotFoundException('Carteira não encontrada.');
    }

    // 2. Get the aggregated summary from the repository
    const summary = await this.walletRepository.getSummary(wallet.id);

    // 3. Format the DTO
    return {
      totalDeposits: summary.deposits.toFixed(2),
      totalWithdrawals: summary.withdrawals.toFixed(2),
      totalBets: summary.bets.toFixed(2),
      totalWins: summary.wins.toFixed(2),
    };
  }
}
