import { Module } from '@nestjs/common';
import { GameEngineController } from './presentation/http/controllers/game-engine.controller';
import { PlayGameUseCase } from './application/use-cases/play-game/play-game.usecase';
import { SlotMachineService } from './application/services/slot-machine.service';
import { PrismaService } from '../../infrastructure/database/prisma/prisma.service';
import { GameLogicFactory } from './application/factories/game-logic.factory';
import { GamesModule } from '../games/games.module';
import { WalletsModule } from '../wallets/wallets.module';

@Module({
  imports: [GamesModule, WalletsModule], // Importa os módulos necessários
  controllers: [GameEngineController],
  providers: [
    // Services & Factories
    SlotMachineService, // Lógica específica para jogos de Slot
    GameLogicFactory, // A fábrica que decide qual lógica usar

    // Use Cases
    PlayGameUseCase,

    // Infrastructure & Repositories
    PrismaService, // Provido diretamente para a transação no Use Case
  ],
  exports: [SlotMachineService],
})
export class GameEngineModule {}
