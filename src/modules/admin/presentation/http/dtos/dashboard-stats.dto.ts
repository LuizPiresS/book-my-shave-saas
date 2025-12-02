import { ApiProperty } from '@nestjs/swagger';

export class DashboardStatsDto {
  @ApiProperty({
    description: 'Número total de jogadores registrados.',
    example: 1520,
  })
  totalPlayers: number;

  @ApiProperty({
    description: 'Valor total depositado por todos os jogadores.',
    example: '25000.50',
  })
  totalDeposits: string;

  @ApiProperty({
    description: 'Valor total sacado por todos os jogadores.',
    example: '12345.00',
  })
  totalWithdrawals: string;

  @ApiProperty({
    description: 'Resultado líquido de caixa (Depósitos - Saques).',
    example: '12655.50',
  })
  netCashFlow: string;

  @ApiProperty({
    description: 'Valor total apostado em todos os jogos.',
    example: '150000.00',
  })
  totalWagered: string;

  @ApiProperty({
    description: 'Valor total ganho em prêmios pelos jogadores.',
    example: '145500.75',
  })
  totalWins: string;

  @ApiProperty({
    description: 'Receita Bruta de Jogo (GGR) = Total Apostado - Total Ganho.',
    example: '4499.25',
  })
  grossGamingRevenue: string;
}
