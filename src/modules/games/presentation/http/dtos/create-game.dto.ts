import { ApiProperty } from '@nestjs/swagger';
import { GameType, Volatility } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNotEmptyObject,
  IsNumber,
  IsObject,
  IsString,
  IsUrl,
  Max,
  Min,
} from 'class-validator';

export class CreateGameDto {
  @ApiProperty({ example: 'Fortune Tiger' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Um emocionante caça-níquel com tema asiático.' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ description: 'Return to Player (percentual)', example: 96.71 })
  @IsNumber()
  @Min(0)
  @Max(100)
  rtp: number;

  @ApiProperty({ enum: Volatility, example: Volatility.MEDIUM })
  @IsEnum(Volatility)
  volatility: Volatility;

  @ApiProperty({
    description: 'O tipo do jogo (ex: SLOT, CRASH).',
    enum: Object.values(GameType),
    example: 'SLOT',
  })
  @IsEnum(GameType)
  type: GameType;

  @ApiProperty({ example: 'https://cdn.example.com/fortune-tiger.png' })
  @IsUrl()
  thumbnailUrl: string;

  @ApiProperty({ example: true, default: true })
  @IsBoolean()
  isActive: boolean;

  @ApiProperty({
    description:
      'Objeto JSON com a configuração completa do jogo (paytable, reels, etc.).',
    example: {
      paytable: { '🍊': 5, '💎': 10, '💰': 25, '🐯': 80 },
      reelConfigs: [
        { '🍒': 20, BAR: 20, '🍊': 40, '💎': 12, '💰': 6, '🐯': 2 },
        { '🍒': 30, BAR: 25, '🍊': 28, '💎': 10, '💰': 5, '🐯': 2 },
        { '🍒': 40, BAR: 25, '🍊': 25, '💎': 7, '💰': 2, '🐯': 1 },
      ],
      paylines: [
        [0, 1, 2],
        [3, 4, 5],
        [6, 7, 8],
        [0, 4, 8],
        [2, 4, 6],
      ],
      wildSymbol: '🐯',
      fillerSymbols: ['🍒', 'BAR'],
    },
  })
  @IsObject()
  @IsNotEmptyObject()
  config: object;
}
