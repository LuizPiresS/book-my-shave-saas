import { Inject, Injectable } from '@nestjs/common';
import { Game } from '@prisma/client';
import {
  GAME_REPOSITORY_TOKEN,
  IGameRepository,
} from '../../../domain/repositories/game.repository.interface';

@Injectable()
export class FindAllActiveGamesUseCase {
  constructor(
    @Inject(GAME_REPOSITORY_TOKEN)
    private readonly gameRepository: IGameRepository,
  ) {}

  async execute(): Promise<Game[]> {
    return this.gameRepository.findMany({ where: { isActive: true } });
  }
}
