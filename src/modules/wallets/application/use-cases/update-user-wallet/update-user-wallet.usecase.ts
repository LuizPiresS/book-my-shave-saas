import { Injectable, NotFoundException } from '@nestjs/common';
import { Wallet } from '@prisma/client';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import { UpdateWalletDto } from '../../../presentation/http/dtos/update-wallet.dto';

@Injectable()
export class UpdateUserWalletUseCase {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Atualiza os dados de uma carteira, como a chave PIX.
   * @param userId O ID do usuário dono da carteira.
   * @param dto Os dados a serem atualizados.
   * @returns A entidade da carteira atualizada.
   */
  async execute(userId: string, dto: UpdateWalletDto): Promise<Wallet> {
    // 1. Busca a carteira para garantir que ela pertence ao usuário.
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      throw new NotFoundException('Carteira não encontrada.');
    }

    // 2. Atualiza a carteira com os novos dados.
    return this.prisma.wallet.update({
      where: { id: wallet.id },
      data: dto, // O DTO contém os campos a serem atualizados (pixKey, pixKeyType).
    });
  }
}
