import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsPositive, Min } from 'class-validator';

export class CreateDepositDto {
  @ApiProperty({
    description: 'O valor a ser depositado.',
    example: 50.0,
    minimum: 20,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Min(20, { message: 'O valor mínimo para depósito é de R$ 20,00.' })
  amount: number;
}