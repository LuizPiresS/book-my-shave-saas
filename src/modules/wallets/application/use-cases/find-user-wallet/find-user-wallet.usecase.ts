import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  IWalletRepository,
  WALLET_REPOSITORY_TOKEN,
} from '../../../domain/repositories/wallet.repository.interface';
import { WalletDto } from '../../../presentation/http/dtos/wallet.dto';
import { Wallet } from '@prisma/client';

@Injectable()
export class FindUserWalletUseCase {
  constructor(
    @Inject(WALLET_REPOSITORY_TOKEN)
    private readonly walletRepository: IWalletRepository,
  ) {}

  async execute(userId: string): Promise<WalletDto> {
    // O método correto no repositório é 'findByUserId', conforme definido na interface.
    const wallet: Wallet | null =
      await this.walletRepository.findByUserId(userId);

    if (!wallet) {
      throw new NotFoundException('Carteira não encontrada.');
    }

    // O DTO é responsável por mapear a entidade para a resposta da API.
    return WalletDto.fromEntity(wallet);
  }
}
