import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsPositive, Min } from 'class-validator';

export class SpinDto {
  @ApiProperty({
    description: 'O valor da aposta para este giro.',
    example: 1.5,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Min(0.5) // Define uma aposta mínima, por exemplo
  betAmount: number;
}
