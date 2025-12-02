import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmptyObject,
  IsObject,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

// eslint-disable-next-line @typescript-eslint/no-extraneous-class
class ReelConfigDto {
  [key: string]: number;
}

export class UpdateGameConfigDto {
  @ApiProperty({
    description: 'A tabela de pagamento do jogo (símbolo: multiplicador).',
    example: { '🍊': 5, '💎': 10, '💰': 25, '🐯': 80 },
  })
  @IsObject()
  @IsNotEmptyObject()
  paytable: Record<string, number>;

  @ApiProperty({
    description: 'A configuração de cada rolo (símbolo: contagem).',
    example: [{ '🍒': 20, BAR: 20, '🍊': 40, '💎': 12, '💰': 6, '🐯': 2 }],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReelConfigDto)
  reelConfigs: Record<string, number>[];

  @ApiProperty({ description: 'As linhas de pagamento.', example: [[0, 1, 2]] })
  @IsArray()
  paylines: number[][];

  @ApiProperty({ description: 'O símbolo Wild.', example: '🐯' })
  @IsString()
  wildSymbol: string;

  @ApiProperty({
    description: 'Símbolos de baixo valor.',
    example: ['🍒', 'BAR'],
  })
  @IsArray()
  fillerSymbols: string[];
}
