import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Game } from '@prisma/client';
import { IUseCase } from '../../../../../shared/domain/use-case.interface';
import {
  IGameRepository,
  GAME_REPOSITORY_TOKEN,
} from '../../../domain/repositories/game.repository.interface';
import { UpdateGameConfigDto } from '../../../presentation/http/dtos/update-game-config.dto';

type UpdateGameConfigRequest = {
  id: string;
  dto: UpdateGameConfigDto;
};

@Injectable()
export class UpdateGameConfigUseCase
  implements IUseCase<UpdateGameConfigRequest, Game>
{
  constructor(
    @Inject(GAME_REPOSITORY_TOKEN)
    private readonly gameRepository: IGameRepository,
  ) {}

  async execute({ id, dto }: UpdateGameConfigRequest): Promise<Game> {
    const gameExists = await this.gameRepository.findById(id);
    if (!gameExists) {
      throw new NotFoundException(`Jogo com ID ${id} não encontrado.`);
    }

    return this.gameRepository.update(id, { config: dto as any });
  }
}
