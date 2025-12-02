import { ApiProperty } from '@nestjs/swagger';

export class WalletSummaryDto {
  @ApiProperty({
    description: 'O valor total de depósitos realizados.',
    example: '1000.00',
  })
  totalDeposits: string;

  @ApiProperty({
    description: 'O valor total de saques realizados.',
    example: '250.50',
  })
  totalWithdrawals: string;

  @ApiProperty({
    description: 'O valor total apostado em jogos.',
    example: '5000.00',
  })
  totalBets: string;

  @ApiProperty({
    description: 'O valor total ganho em prêmios de jogos.',
    example: '4850.75',
  })
  totalWins: string;
}
