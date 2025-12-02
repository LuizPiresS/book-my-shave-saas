import { GameConfig } from '../../application/types/game-config.type';

export interface PlayResult {
  totalWin: number;
  // Padronizando o retorno para incluir a grade de símbolos, que é essencial para o frontend.
  gridSymbols: string[];
}

export interface IGameLogic {
  // O betAmount é um `number` pois vem do DTO e a lógica interna já lida com a precisão.
  play(config: GameConfig, betAmount: number): PlayResult;
}
