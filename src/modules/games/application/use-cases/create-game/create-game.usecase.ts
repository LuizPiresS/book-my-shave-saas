import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { Game } from '@prisma/client';
import {
  GAME_REPOSITORY_TOKEN,
  IGameRepository,
} from '../../../domain/repositories/game.repository.interface';
import { CreateGameDto } from '../../../presentation/http/dtos/create-game.dto';

@Injectable()
export class CreateGameUseCase {
  constructor(
    @Inject(GAME_REPOSITORY_TOKEN)
    private readonly gameRepository: IGameRepository,
  ) {}

  async execute(dto: CreateGameDto): Promise<Game> {
    const existingGame = await this.gameRepository.findByName(dto.name);
    if (existingGame) {
      throw new ConflictException('Um jogo com este nome já existe.');
    }

    return this.gameRepository.create(dto);
  }
}
