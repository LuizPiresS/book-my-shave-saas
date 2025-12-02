import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsPositive, IsUUID } from 'class-validator';

export class GrantBonusDto {
  @ApiProperty({
    description: 'O ID do usuário que receberá o bônus.',
    example: 'a1b2c3d4-e5f6-7890-1234-567890abcdef',
  })
  @IsUUID()
  userId: string;

  @ApiProperty({
    description: 'O valor do bônus a ser concedido.',
    example: 50.0,
  })
  @IsNumber()
  @IsPositive()
  amount: number;
}
