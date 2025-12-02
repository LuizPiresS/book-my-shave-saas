import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../../auth/application/guards/jwt-auth.guard';
import { AuthUser } from '../../../../auth/decorators/auth-user.decorator';
import { AuthenticatedUser } from '../../../../auth/domain/strategies/jwt.strategy';
import { PlayGameUseCase } from '../../../application/use-cases/play-game/play-game.usecase';
import { PlayGameDto } from '../dtos/play-game.dto';
import { PlayResultDto } from '../dtos/play-result.dto';
import { Throttle } from '@nestjs/throttler';

@ApiTags('Motor de Jogo (Game Engine)')
@Controller('games')
export class GameEngineController {
  constructor(private readonly playGameUseCase: PlayGameUseCase) {}

  @Post('play')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Executa uma rodada/giro em um jogo',
    description:
      'Endpoint principal para que um jogador autenticado possa fazer uma aposta em um jogo específico.',
  })
  @ApiResponse({
    status: 200,
    description: 'Resultado da jogada retornado com sucesso.',
    type: PlayResultDto,
  })
  @ApiResponse({
    status: 422,
    description: 'Saldo insuficiente para a aposta.',
  })
  @ApiResponse({
    status: 404,
    description: 'Jogo ou carteira do usuário não encontrados.',
  })
  @Throttle({ default: { limit: 120, ttl: 60000 } }) // 120 requisições por minuto por usuário
  play(
    @AuthUser() user: AuthenticatedUser,
    @Body() playGameDto: PlayGameDto,
  ): Promise<PlayResultDto> {
    return this.playGameUseCase.execute(user.id, playGameDto);
  }
}
