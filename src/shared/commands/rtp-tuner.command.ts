import { Command, Option } from 'nestjs-command';
import { Injectable } from '@nestjs/common';
import { Decimal } from '@prisma/client/runtime/library';
import * as crypto from 'crypto';
import * as cliProgress from 'cli-progress';
import { SlotMachineService } from '../../modules/game-engine/application/services/slot-machine.service';
import { GameConfig } from '../../modules/game-engine/application/types/game-config.type';
import { PrismaService } from '../../infrastructure/database/prisma/prisma.service';

@Injectable()
export class RtpTunerCommand {
  constructor(
    private readonly slotMachineService: SlotMachineService,
    private readonly prisma: PrismaService,
  ) {}

  @Command({
    command: 'tune:rtp',
    describe:
      'Ajusta a configuração de um jogo para se aproximar de um RTP alvo.',
  })
  async run(
    @Option({
      name: 'target-rtp',
      describe: 'O RTP alvo (ex: 95.5)',
      type: 'number',
      demandOption: true,
      alias: 't',
    })
    targetRtp: number,
    @Option({
      name: 'game',
      describe: 'Nome do jogo a ser ajustado',
      type: 'string',
      default: 'Fortune Tiger',
      alias: 'g',
    })
    gameName: string,
    @Option({
      name: 'iterations',
      describe: 'Número de tentativas de mutação',
      type: 'number',
      default: 1000,
      alias: 'i',
    })
    iterations: number,
    @Option({
      name: 'spins',
      describe: 'Número de giros por simulação para avaliar o RTP',
      type: 'number',
      default: 100000, // Menor para ser mais rápido
      alias: 's',
    })
    spinsPerIteration: number,
  ) {
    console.log(`--- Iniciando Otimizador de RTP para "${gameName}" ---`);
    console.log(`Alvo: ${targetRtp.toFixed(2)}%`);
    console.log(`Iterações: ${iterations.toLocaleString('pt-BR')}`);
    console.log(
      `Giros por iteração: ${spinsPerIteration.toLocaleString('pt-BR')}`,
    );

    const initialGame = await this.prisma.game.findUnique({
      where: { name: gameName },
    });

    if (!initialGame || typeof initialGame.config !== 'object') {
      console.error(
        `Erro: Jogo "${gameName}" ou sua configuração não foi encontrado.`,
      );
      return;
    }

    let bestConfig = initialGame.config as unknown as GameConfig;
    let currentRtp = await this.runSimulation(bestConfig, spinsPerIteration);
    let bestDifference = Math.abs(currentRtp - targetRtp);

    console.log(
      `\nConfiguração Inicial - RTP: ${currentRtp.toFixed(4)}% (Diferença: ${bestDifference.toFixed(4)}%)`,
    );

    const progressBar = new cliProgress.SingleBar(
      {
        format:
          'Otimizando [{bar}] {percentage}% | Iter: {value}/{total} | Melhor RTP: {rtp}% | Alvo: {targetRtp}%',
      },
      cliProgress.Presets.shades_classic,
    );
    progressBar.start(iterations, 0, {
      rtp: currentRtp.toFixed(4),
      targetRtp: targetRtp.toFixed(2),
    });

    for (let i = 0; i < iterations; i++) {
      // Lógica de mutação "inteligente": decide se deve aumentar ou diminuir o RTP.
      const direction = currentRtp < targetRtp ? 'increase' : 'decrease';

      const mutatedConfig = this.mutateConfig(bestConfig, direction);
      const newRtp = await this.runSimulation(mutatedConfig, spinsPerIteration);
      const newDifference = Math.abs(newRtp - targetRtp);

      if (newDifference < bestDifference) {
        bestConfig = mutatedConfig;
        bestDifference = newDifference;
        currentRtp = newRtp;
        console.log(
          `\n[Iteração ${i + 1}] MELHORIA! Novo RTP: ${currentRtp.toFixed(4)}% (Diferença: ${bestDifference.toFixed(4)}%)`,
        );
      }

      progressBar.increment({
        rtp: currentRtp.toFixed(4),
      });
    }

    progressBar.stop();

    console.log('\n--- Otimização Concluída ---');
    console.log(`Melhor RTP encontrado: ${currentRtp.toFixed(4)}%`);
    console.log(`Diferença para o alvo: ${bestDifference.toFixed(4)}%`);
    console.log('\nMelhor Configuração Encontrada:');
    console.log(JSON.stringify(bestConfig, null, 2));
    console.log(
      '\nPara aplicar esta configuração, use a API PATCH /games/{id}/config com o JSON acima.',
    );
  }

  /**
   * Realiza uma pequena alteração aleatória na configuração dos rolos.
   * A mutação é "dirigida": ela tenta aumentar ou diminuir o RTP trocando
   * símbolos de baixo valor por símbolos de alto valor, ou vice-versa.
   */
  private mutateConfig(
    config: GameConfig,
    direction: 'increase' | 'decrease',
  ): GameConfig {
    // Deep copy para não alterar o original
    const newConfig = JSON.parse(JSON.stringify(config));

    // Separa os símbolos entre os que pagam (alto valor) e os que não pagam (baixo valor).
    const highValueSymbols = Object.keys(newConfig.paytable);
    const lowValueSymbols = newConfig.fillerSymbols;

    // Se não for possível fazer uma troca direcionada, retorna a configuração sem alterações.
    if (highValueSymbols.length === 0 || lowValueSymbols.length === 0) {
      return newConfig;
    }

    const reelIndex = crypto.randomInt(0, newConfig.reelConfigs.length);
    const reelToMutate = newConfig.reelConfigs[reelIndex];

    if (direction === 'increase') {
      // Para AUMENTAR o RTP, trocamos um símbolo de baixo valor por um de alto valor.
      const symbolToRemove =
        lowValueSymbols[crypto.randomInt(0, lowValueSymbols.length)];
      const symbolToAdd =
        highValueSymbols[crypto.randomInt(0, highValueSymbols.length)];

      if (reelToMutate[symbolToRemove] > 0) {
        reelToMutate[symbolToRemove]--;
        reelToMutate[symbolToAdd]++;
      }
    } else {
      // Para DIMINUIR o RTP, trocamos um símbolo de alto valor por um de baixo valor.
      const symbolToRemove =
        highValueSymbols[crypto.randomInt(0, highValueSymbols.length)];
      const symbolToAdd =
        lowValueSymbols[crypto.randomInt(0, lowValueSymbols.length)];

      if (reelToMutate[symbolToRemove] > 0) {
        reelToMutate[symbolToRemove]--;
        reelToMutate[symbolToAdd]++;
      }
    }

    return newConfig;
  }

  /**
   * Roda uma simulação e retorna o RTP. É uma versão simplificada do comando de simulação.
   */
  private async runSimulation(
    config: GameConfig,
    numSpins: number,
  ): Promise<number> {
    const betAmount = new Decimal(1);
    let totalWagered = new Decimal(0);
    let totalWon = new Decimal(0);

    for (let i = 0; i < numSpins; i++) {
      totalWagered = totalWagered.add(betAmount);

      // Geramos sementes aleatórias para cada giro da simulação.
      const serverSeed = crypto.randomBytes(32).toString('hex');
      const clientSeed = crypto.randomBytes(16).toString('hex');
      const nonce = i + 1;

      const result = this.slotMachineService.play(
        config,
        betAmount.toNumber(),
        serverSeed,
        clientSeed,
        nonce,
      );
      if (result.totalWin > 0) {
        totalWon = totalWon.add(new Decimal(result.totalWin));
      }
    }

    if (totalWagered.isZero()) return 0;
    return totalWon.div(totalWagered).mul(100).toNumber();
  }
}
