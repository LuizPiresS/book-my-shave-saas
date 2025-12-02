import { ApiProperty } from '@nestjs/swagger';

class WalletResultDto {
  @ApiProperty({
    description: 'O saldo de dinheiro real atualizado após o giro.',
    example: '148.25',
  })
  realBalance: string;

  @ApiProperty({
    description: 'O saldo de bônus atualizado após o giro.',
    example: '47.50',
  })
  bonusBalance: string;
}

export class PlayResultDto {
  @ApiProperty({
    description: 'A grade de símbolos resultante do giro.',
    example: ['🍊', '💎', '💰', '🐯', '🍊', '💎', '💰', '🐯', '🍊'],
  })
  gridSymbols: string[];

  @ApiProperty({
    description: 'O valor total ganho neste giro.',
    example: 25.0,
  })
  totalWin: number;

  @ApiProperty({
    description: 'O estado atualizado da carteira do jogador.',
    type: WalletResultDto,
  })
  wallet: WalletResultDto;
}
