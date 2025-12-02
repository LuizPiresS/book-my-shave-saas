import { ActiveBonus, Prisma, TransactionType, Wallet } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

export const WALLET_REPOSITORY_TOKEN = Symbol('IWalletRepository');

export interface IWalletRepository {
  findByUserId(userId: string): Promise<Wallet | null>;
  update(id: string, data: Prisma.WalletUpdateInput): Promise<Wallet>;
  getSummary(walletId: string): Promise<{
    deposits: Decimal;
    withdrawals: Decimal;
    bets: Decimal;
    wins: Decimal;
  }>;
  findActiveBonusByWalletId(walletId: string): Promise<ActiveBonus | null>;
}
