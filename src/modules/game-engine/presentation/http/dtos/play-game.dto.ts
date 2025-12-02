import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class PlayGameDto {
  @ApiProperty({
    description: 'O ID do jogo a ser jogado.',
    example: 'a1b2c3d4-e5f6-g7h8-i9j0-k1l2m3n4o5p6',
  })
  @IsUUID()
  @IsNotEmpty()
  gameId: string;

  @ApiProperty({
    description: 'O valor da aposta para este giro.',
    example: 1.5,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Min(0.5) // Aposta mínima de 0.50
  betAmount: number;

  @ApiProperty({
    description:
      'Semente do cliente para o sistema "Provably Fair". Pode ser qualquer string. Se não for fornecida, uma padrão será usada.',
    example: 'my-lucky-seed-12345',
    required: false,
  })
  @IsString()
  @IsOptional()
  clientSeed?: string;
}
