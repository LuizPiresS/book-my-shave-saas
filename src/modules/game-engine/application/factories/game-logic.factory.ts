import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { GameType } from '@prisma/client';
import { SlotMachineService } from '../services/slot-machine.service';
import { IGameLogic } from '../types/game-logic.interface';

@Injectable()
export class GameLogicFactory {
  constructor(private readonly slotMachineService: SlotMachineService) {}

  /**
   * Retorna a implementação da lógica de jogo apropriada com base no tipo de jogo.
   * Este é um exemplo do Padrão de Projeto Strategy/Factory.
   * @param type O tipo do jogo (ex: SLOT, CRASH).
   */
  getGameLogic(type: GameType): IGameLogic {
    switch (type) {
      case GameType.SLOT:
        return this.slotMachineService;
      // Futuramente, outros tipos de jogo seriam adicionados aqui.
      // case GameType.CRASH:
      //   return this.crashGameService;
      default:
        throw new InternalServerErrorException(
          `Nenhuma lógica de jogo implementada para o tipo: ${type}`,
        );
    }
  }
}
