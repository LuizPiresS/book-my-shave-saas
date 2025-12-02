import { GameConfig } from './game-config.type';

/**
 * Define o contrato para a lógica de um jogo.
 * Cada tipo de jogo (SLOT, CRASH, etc.) terá uma implementação desta interface.
 */
export interface IGameLogic {
  /**
   * Executa a lógica principal de uma jogada.
   * @param config A configuração específica do jogo.
   * @param betAmount O valor da aposta.
   * @param serverSeed A semente do servidor para o sistema "Provably Fair".
   * @param clientSeed A semente do cliente para o sistema "Provably Fair".
   * @param nonce O nonce da jogada para o sistema "Provably Fair".
   */
  play(
    config: GameConfig,
    betAmount: number,
    serverSeed: string,
    clientSeed: string,
    nonce: number,
  ): {
    gridSymbols: string[];
    totalWin: number;
    winningPaylines: { line: number[]; symbol: string }[];
  };
}
