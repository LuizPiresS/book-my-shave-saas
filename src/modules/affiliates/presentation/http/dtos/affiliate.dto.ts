import { ApiProperty } from '@nestjs/swagger';
import { Decimal } from '@prisma/client/runtime/library';

export class AffiliateDto {
  @ApiProperty({
    description: 'O ID único do afiliado.',
    example: 'a1b2c3d4-e5f6-7890-1234-567890abcdef',
  })
  id: string;

  @ApiProperty({
    description: 'O código de referência único do afiliado.',
    example: 'JOGADOR777A1B2',
  })
  referralCode: string;

  @ApiProperty({
    description: 'O link de indicação completo para o afiliado compartilhar.',
    example: 'https://goldentiger.bet/register?ref=JOGADOR777A1B2',
  })
  referralLink: string;

  @ApiProperty({
    description: 'A taxa de comissão do afiliado (ex: 0.25 para 25%).',
    example: 0.25,
  })
  commissionRate: Decimal;

  @ApiProperty({
    description: 'A data de criação do perfil de afiliado.',
    example: '2025-08-04T12:30:00.000Z',
  })
  createdAt: Date;
}