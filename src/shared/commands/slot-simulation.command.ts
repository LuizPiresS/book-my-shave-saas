import { Command, Option } from 'nestjs-command';
import { Injectable } from '@nestjs/common';
import { Decimal } from '@prisma/client/runtime/library';
import { SlotMachineService } from '../../modules/game-engine/application/services/slot-machine.service';
import * as cliProgress from 'cli-progress';
import * as crypto from 'crypto';
import { GameConfig } from '../../modules/game-engine/application/types/game-config.type';
import { PrismaService } from '../../infrastructure/database/prisma/prisma.service';

@Injectable()
export class SlotSimulationCommand {
  constructor(
    private readonly slotMachineService: SlotMachineService,
    private readonly prisma: PrismaService,
  ) {}

  @Command({
    command: 'simulate:slot',
    describe:
      'Roda uma simulação para um jogo de slot para calcular RTP e Hit Rate.',
  })
  async run(
    @Option({
      name: 'spins',
      describe: 'Número de giros para simular',
      type: 'number',
      default: 1000000,
      alias: 's',
    })
    numSpins: number,
    @Option({
      name: 'game',
      describe: 'Nome do jogo a ser simulado (do banco de dados)',
      type: 'string',
      default: 'Fortune Tiger',
      alias: 'g',
    })
    gameName: string,
  ) {
    console.log(
      `--- Iniciando Simulação de Slot com ${numSpins.toLocaleString(
        'pt-BR',
      )} giros para o jogo "${gameName}" ---`,
    );

    // Busca a configuração do jogo do banco de dados.
    const game = await this.prisma.game.findUnique({
      where: { name: gameName },
    });

    if (!game) {
      console.error(
        `\nErro: Jogo com o nome "${gameName}" não encontrado no banco de dados.`,
      );
      return;
    }

    if (!game.config || typeof game.config !== 'object') {
      console.error(
        `\nErro: O jogo "${gameName}" não possui uma configuração válida.`,
      );
      return;
    }

    console.log(
      `Configuração do jogo "${game.name}" carregada do banco de dados.`,
    );
    const gameConfig = game.config as unknown as GameConfig;

    const betAmount = new Decimal(1); // Aposta fixa de 1 unidade monetária para simplificar.
    let totalWagered = new Decimal(0);
    let totalWon = new Decimal(0);
    let winningSpins = 0;

    const startTime = Date.now();

    const progressBar = new cliProgress.SingleBar(
      {},
      cliProgress.Presets.shades_classic,
    );
    progressBar.start(numSpins, 0);

    for (let i = 0; i < numSpins; i++) {
      totalWagered = totalWagered.add(betAmount);

      // Para a simulação, geramos sementes aleatórias a cada giro para garantir
      // que não estamos testando o mesmo resultado repetidamente.
      const serverSeed = crypto.randomBytes(32).toString('hex');
      const clientSeed = crypto.randomBytes(16).toString('hex');
      const nonce = i + 1;

      const result = this.slotMachineService.play(
        gameConfig,
        betAmount.toNumber(),
        serverSeed,
        clientSeed,
        nonce,
      );

      if (result.totalWin > 0) {
        totalWon = totalWon.add(new Decimal(result.totalWin));
        winningSpins++;
      }

      progressBar.increment();
    }

    progressBar.stop();

    const endTime = Date.now();
    const durationInSeconds = (endTime - startTime) / 1000;

    const houseProfit = totalWagered.sub(totalWon);
    const rtp = totalWagered.isZero()
      ? new Decimal(0)
      : totalWon.div(totalWagered).mul(100);
    const hitRate = (winningSpins / numSpins) * 100;

    console.log('\n--- Resultados da Simulação ---');
    console.log(`Duração: ${durationInSeconds.toFixed(2)} segundos`);
    console.log(`Total Apostado: ${totalWagered.toFixed(2)}`);
    console.log(`Total Ganho: ${totalWon.toFixed(2)}`);
    console.log(`Lucro da Casa: ${houseProfit.toFixed(2)}`);
    console.log(
      `Giros com Prêmio (Hit): ${winningSpins.toLocaleString('pt-BR')}`,
    );
    console.log('---------------------------------');
    console.log(`Taxa de Acerto (Hit Rate): ${hitRate.toFixed(4)}%`);
    console.log(`Retorno ao Jogador (RTP): ${rtp.toFixed(4)}%`);
    console.log('---------------------------------');
  }
}
