import { Injectable } from '@nestjs/common';
import { Decimal } from '@prisma/client/runtime/library';
import * as crypto from 'crypto';
import { GameConfig } from '../types/game-config.type';
import { IGameLogic } from '../types/game-logic.interface';

@Injectable()
export class SlotMachineService implements IGameLogic {
  // Adicionamos um cache em memória para os rolos (reel strips).
  // A chave será a configuração do rolo em formato JSON, e o valor será o array de símbolos.
  private reelStripCache = new Map<string, string[]>();

  /**
   * Executa a lógica de um giro de caça-níquel.
   * @param config A configuração do jogo (paytable, rolos, etc.).
   * @param betAmount O valor da aposta.
   * @param serverSeed
   * @param clientSeed
   * @param nonce
   * @returns Um objeto com a grade de símbolos resultante e o valor total ganho.
   */
  public play(
    config: GameConfig,
    betAmount: number,
    // Adicionamos os parâmetros para o jogo comprovadamente justo.
    serverSeed: string,
    clientSeed: string,
    nonce: number,
  ): {
    gridSymbols: string[];
    totalWin: number;
    winningPaylines: { line: number[]; symbol: string }[];
  } {
    const gridSymbols = this.generateGrid(
      config,
      serverSeed,
      clientSeed,
      nonce,
    );
    const { totalWin, winningPaylines } = this.checkWins(
      gridSymbols,
      config,
      betAmount,
    );

    return {
      gridSymbols,
      totalWin,
      winningPaylines,
    };
  }

  /**
   * Gera uma grade 3x3 de símbolos com base na configuração dos rolos.
   * @param config A configuração do jogo.
   * @param serverSeed
   * @param clientSeed
   * @param nonce
   * @returns Um array de 9 símbolos representando a grade.
   */
  private generateGrid(
    config: GameConfig,
    serverSeed: string,
    clientSeed: string,
    nonce: number,
  ): string[] {
    const finalGridSymbols: string[] = [];
    // Busca os rolos do cache ou os constrói se for a primeira vez.
    const reelStrips = config.reelConfigs.map((reelConfig) =>
      this.getCachedReelStrip(reelConfig),
    );

    // Cria um gerador de números aleatórios determinístico baseado nas sementes.
    const rng = this.createDeterministicRng(serverSeed, clientSeed, nonce);

    for (let i = 0; i < 9; i++) {
      const col = i % 3;
      const reelStrip = reelStrips[col];

      // Usa o RNG determinístico para obter um número entre 0 e 1.
      const randomValue = rng();
      // Mapeia o valor para um índice do rolo.
      const randomIndex = Math.floor(randomValue * reelStrip.length);

      finalGridSymbols.push(reelStrip[randomIndex]);
    }
    return finalGridSymbols;
  }

  private getCachedReelStrip(reelConfig: Record<string, number>): string[] {
    const cacheKey = JSON.stringify(reelConfig);
    if (this.reelStripCache.has(cacheKey)) {
      return this.reelStripCache.get(cacheKey)!;
    }

    const strip = this.buildReelStrip(reelConfig);
    this.reelStripCache.set(cacheKey, strip);
    return strip;
  }

  /**
   * Constrói um "rolo" (array de símbolos) com base nos pesos definidos.
   * @param reelConfig O objeto de configuração para um único rolo.
   * @returns Um array de símbolos ponderado.
   */
  private buildReelStrip(reelConfig: Record<string, number>): string[] {
    const strip: string[] = [];
    for (const [symbol, count] of Object.entries(reelConfig)) {
      for (let i = 0; i < count; i++) {
        strip.push(symbol);
      }
    }
    // O embaralhamento é desnecessário, pois a seleção de um índice aleatório já garante a aleatoriedade.
    return strip;
  }

  /**
   * Verifica todas as linhas de pagamento para encontrar combinações vencedoras.
   * @param gridSymbols A grade de 9 símbolos.
   * @param config A configuração do jogo.
   * @param betAmount O valor da aposta.
   * @returns O valor total ganho.
   */
  private checkWins(
    gridSymbols: string[],
    config: GameConfig,
    betAmount: number,
  ): {
    totalWin: number;
    winningPaylines: { line: number[]; symbol: string }[];
  } {
    let totalWin = new Decimal(0);
    const fillerSymbolsSet = new Set(config.fillerSymbols);
    const winningPaylines: { line: number[]; symbol: string }[] = [];

    for (const line of config.paylines) {
      const lineSymbols = [
        gridSymbols[line[0]],
        gridSymbols[line[1]],
        gridSymbols[line[2]],
      ];

      // Ignora linhas que contêm símbolos de preenchimento
      if (lineSymbols.some((symbol) => fillerSymbolsSet.has(symbol))) {
        continue;
      }

      const winningSymbol = this.getWinningSymbol(
        lineSymbols,
        config.wildSymbol,
      );

      if (winningSymbol) {
        const winMultiplier = config.paytable[winningSymbol] || 0;
        totalWin = totalWin.add(new Decimal(winMultiplier).mul(betAmount));
        winningPaylines.push({ line, symbol: winningSymbol });
      }
    }

    return { totalWin: totalWin.toNumber(), winningPaylines };
  }

  /**
   * Determina o símbolo vencedor de uma linha, considerando o coringa.
   * @param lineSymbols Os 3 símbolos de uma linha de pagamento.
   * @param wildSymbol O símbolo coringa.
   * @returns O símbolo vencedor ou null se não houver vitória.
   */
  private getWinningSymbol(
    lineSymbols: string[],
    wildSymbol: string,
  ): string | null {
    const distinctSymbols = new Set(lineSymbols);

    // Caso 1: Apenas um símbolo distinto (ex: ['💎', '💎', '💎'] ou ['🐯', '🐯', '🐯']).
    if (distinctSymbols.size === 1) {
      return lineSymbols[0];
    }

    // Caso 2: Dois símbolos distintos, onde um deles deve ser o coringa (ex: ['💎', '🐯', '💎']).
    if (distinctSymbols.size === 2 && distinctSymbols.has(wildSymbol)) {
      // O símbolo vencedor é aquele que não é o coringa.
      return lineSymbols.find((s) => s !== wildSymbol)!;
    }

    return null;
  }

  /**
   * Cria uma função de gerador de números aleatórios (RNG) determinística.
   * A mesma combinação de sementes e nonce sempre produzirá a mesma sequência de números.
   * @param serverSeed Semente secreta do servidor.
   * @param clientSeed Semente fornecida pelo cliente.
   * @param nonce Número único para a aposta.
   * @returns Uma função que, quando chamada, retorna um número pseudoaleatório entre 0 e 1.
   */
  private createDeterministicRng(
    serverSeed: string,
    clientSeed: string,
    nonce: number,
  ): () => number {
    let counter = 0;
    return () => {
      const hmac = crypto.createHmac('sha256', serverSeed);
      hmac.update(`${clientSeed}:${nonce}:${counter}`);
      const hex = hmac.digest('hex');

      // Pega os primeiros 8 caracteres do hash e converte para um número.
      const int = parseInt(hex.substring(0, 8), 16);
      counter++;
      // Retorna um número "flutuante" entre 0 e 1.
      return int / 0x100000000;
    };
  }
}
