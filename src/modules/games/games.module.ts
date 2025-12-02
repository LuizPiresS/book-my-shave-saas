import { Module } from '@nestjs/common';
import { GamesController } from './presentation/http/controllers/games.controller';
import { GamesService } from './application/services/games.service';
import { CreateGameUseCase } from './application/use-cases/create-game/create-game.usecase';
import { FindAllActiveGamesUseCase } from './application/use-cases/find-all-active-games/find-all-active-games.usecase';
import { GAME_REPOSITORY_TOKEN } from './domain/repositories/game.repository.interface';
import { PrismaGameRepository } from './infrastructure/repositories/game.repository';
import { PrismaService } from '../../infrastructure/database/prisma/prisma.service';

@Module({
  controllers: [GamesController],
  providers: [
    GamesService,
    CreateGameUseCase,
    FindAllActiveGamesUseCase,
    PrismaService,
    {
      provide: GAME_REPOSITORY_TOKEN,
      useClass: PrismaGameRepository,
    },
  ],
  exports: [GAME_REPOSITORY_TOKEN], // Exporta o repositório para outros módulos
})
export class GamesModule {}
