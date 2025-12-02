import { ApiProperty } from '@nestjs/swagger';
import { PixKeyType, Wallet } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

export class WalletDto {
  @ApiProperty({
    description: 'O saldo de dinheiro real (depositado) da carteira.',
    example: '150.75',
  })
  realBalance: string;

  @ApiProperty({
    description: 'O saldo de bônus da carteira.',
    example: '50.00',
  })
  bonusBalance: string;

  @ApiProperty({
    description: 'O saldo total combinado (real + bônus).',
    example: '200.75',
  })
  totalBalance: string;

  @ApiProperty({
    description: 'O tipo da chave PIX configurada, se houver.',
    enum: PixKeyType,
    example: PixKeyType.EMAIL,
    required: false,
  })
  pixKeyType: PixKeyType | null;

  @ApiProperty({
    description: 'A chave PIX configurada, se houver.',
    example: 'jogador@email.com',
    required: false,
  })
  pixKey: string | null;

  // Método estático para transformar a entidade do Prisma em DTO
  static fromEntity(wallet: Wallet): WalletDto {
    const realBalance = new Decimal(wallet.realBalance);
    const bonusBalance = new Decimal(wallet.bonusBalance);
    return {
      realBalance: realBalance.toFixed(2),
      bonusBalance: bonusBalance.toFixed(2),
      totalBalance: realBalance.add(bonusBalance).toFixed(2),
      pixKeyType: wallet.pixKeyType,
      pixKey: wallet.pixKey,
    };
  }
}
