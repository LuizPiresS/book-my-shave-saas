import { Injectable } from '@nestjs/common';
import { CreateGameUseCase } from '../use-cases/create-game/create-game.usecase';
import { FindAllActiveGamesUseCase } from '../use-cases/find-all-active-games/find-all-active-games.usecase';
import { CreateGameDto } from '../../presentation/http/dtos/create-game.dto';

@Injectable()
export class GamesService {
  constructor(
    private readonly createGameUseCase: CreateGameUseCase,
    private readonly findAllActiveGamesUseCase: FindAllActiveGamesUseCase,
  ) {}

  create(createGameDto: CreateGameDto) {
    return this.createGameUseCase.execute(createGameDto);
  }

  findAllActive() {
    return this.findAllActiveGamesUseCase.execute();
  }
}
