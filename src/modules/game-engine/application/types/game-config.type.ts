/**
 * Define a estrutura de configuração para um jogo de caça-níquel.
 * Esta configuração é armazenada no campo 'config' do modelo Game no banco de dados.
 */
export type GameConfig = {
  /**
   * Tabela de pagamento. Mapeia um símbolo a um multiplicador de aposta.
   * @example { '🍊': 5, '💎': 10, '🐯': 80 }
   */
  paytable: Record<string, number>;

  /**
   * Configuração dos rolos. É um array onde cada objeto representa um rolo.
   * As chaves são os símbolos e os valores são seus "pesos" (frequência).
   * @example [{ '🍒': 20, '🍊': 40, '🐯': 2 }, { ... }, { ... }]
   */
  reelConfigs: Record<string, number>[];

  /**
   * Linhas de pagamento. É um array de arrays, onde cada array interno
   * representa uma linha de pagamento válida com os índices da grade (0-8).
   * @example [[0, 1, 2], [3, 4, 5], [0, 4, 8]]
   */
  paylines: number[][];

  /**
   * O símbolo que funciona como coringa.
   * @example '🐯'
   */
  wildSymbol: string;

  /**
   * Símbolos que não pagam prêmios (usados para preenchimento).
   * @example ['🍒', 'BAR']
   */
  fillerSymbols: string[];
};
