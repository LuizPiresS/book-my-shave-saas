import {
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { TransactionType } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import * as crypto from 'crypto';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import {
  GAME_REPOSITORY_TOKEN,
  IGameRepository,
} from '../../../../games/domain/repositories/game.repository.interface';
import { GameLogicFactory } from '../../factories/game-logic.factory';
import { PlayGameDto } from '../../../presentation/http/dtos/play-game.dto';
import { PlayResultDto } from '../../../presentation/http/dtos/play-result.dto';
import { TrackBonusWagerUseCase } from '../../../../wallets/application/use-cases/track-bonus-wager/track-bonus-wager.usecase';

@Injectable()
export class PlayGameUseCase {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(GAME_REPOSITORY_TOKEN)
    private readonly gameRepository: IGameRepository,
    private readonly gameLogicFactory: GameLogicFactory,
    private readonly trackBonusWagerUseCase: TrackBonusWagerUseCase, // Injeta o novo caso de uso
  ) {}

  async execute(
    userId: string,
    playGameDto: PlayGameDto,
  ): Promise<PlayResultDto> {
    // O clientSeed e nonce viriam do DTO.
    // Para simplificar, vamos gerá-los aqui por enquanto.
    const {
      gameId,
      betAmount,
      clientSeed = 'default-client-seed',
    } = playGameDto;

    // Busca o jogo para garantir que ele existe e está ativo.
    const game = await this.gameRepository.findActiveById(gameId);
    if (!game) {
      throw new NotFoundException('Jogo não encontrado ou inativo.');
    }

    // Seleciona a lógica de jogo apropriada usando a Factory.
    const gameLogic = this.gameLogicFactory.getGameLogic(game.type);
    const gameConfig = game.config as any;

    // --- LÓGICA PROVABLY FAIR ---
    // 1. Gerar a semente do servidor e seu hash.
    const serverSeed = crypto.randomBytes(32).toString('hex');
    const serverSeedHash = crypto
      .createHash('sha256')
      .update(serverSeed)
      .digest('hex');

    // Executa a lógica do jogo dentro de uma transação do Prisma.
    const { playResult, finalWalletState } = await this.prisma.$transaction(
      async (tx) => {
        // 1. Obter a carteira do usuário com lock para evitar condições de corrida.
        const wallet = await tx.wallet.findUnique({
          where: { userId },
        });

        if (!wallet) {
          throw new NotFoundException(
            'Carteira não encontrada para o usuário.',
          );
        }

        const nonce =
          (await tx.transaction.count({ where: { walletId: wallet.id } })) + 1;

        // 2. Verificar se o saldo total (real + bônus) é suficiente
        const totalBalance = wallet.realBalance.add(wallet.bonusBalance);
        if (totalBalance.lt(betAmount)) {
          throw new UnprocessableEntityException('Saldo insuficiente.');
        }

        // 3. Debitar o valor da aposta (Lógica de Saldo Real > Bônus)
        let realAmountDebited = new Decimal(0);
        let bonusAmountDebited = new Decimal(0);
        let remainingBet = new Decimal(betAmount);

        // Usa o saldo real primeiro
        if (wallet.realBalance.gt(0)) {
          realAmountDebited = Decimal.min(wallet.realBalance, remainingBet);
          remainingBet = remainingBet.sub(realAmountDebited);
        }

        // Se ainda faltar, usa o saldo de bônus
        if (remainingBet.gt(0) && wallet.bonusBalance.gt(0)) {
          bonusAmountDebited = Decimal.min(wallet.bonusBalance, remainingBet);
          remainingBet = remainingBet.sub(bonusAmountDebited);
        }

        // Se mesmo assim o saldo não cobrir (caso raro de concorrência), falha.
        if (remainingBet.gt(0)) {
          throw new UnprocessableEntityException(
            'Falha ao debitar o valor da aposta. Saldo inconsistente.',
          );
        }

        // Atualiza os saldos na carteira
        let updatedWallet = await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            realBalance: { decrement: realAmountDebited },
            bonusBalance: { decrement: bonusAmountDebited },
          },
        });

        // --- Lógica do Jogo ---
        // A lógica do jogo é chamada aqui, dentro da transação.
        const playResult = gameLogic.play(
          gameConfig,
          betAmount,
          serverSeed,
          clientSeed,
          nonce,
        );

        // 4. Se houver ganhos, creditar na carteira
        // Regra de negócio: Ganhos sempre vão para o saldo REAL.
        if (playResult.totalWin > 0) {
          updatedWallet = await tx.wallet.update({
            where: { id: wallet.id },
            data: { realBalance: { increment: playResult.totalWin } },
          });
        }

        // 5. Registrar as transações no livro-razão
        // Transação de Aposta (BET) - pode gerar uma ou duas transações
        if (realAmountDebited.gt(0)) {
          await tx.transaction.create({
            data: {
              wallet: { connect: { id: wallet.id } },
              game: { connect: { id: game.id } },
              type: TransactionType.BET,
              amount: realAmountDebited,
              description: `Aposta (saldo real) no jogo ${game.name}`,
              serverSeed,
              serverSeedHash,
              clientSeed,
              nonce,
            },
          });
        }
        if (bonusAmountDebited.gt(0)) {
          await tx.transaction.create({
            data: {
              wallet: { connect: { id: wallet.id } },
              game: { connect: { id: game.id } },
              type: TransactionType.BET,
              amount: bonusAmountDebited,
              description: `Aposta (saldo de bônus) no jogo ${game.name}`,
              serverSeed,
              serverSeedHash,
              clientSeed,
              nonce,
            },
          });
        }

        // Transação de Prêmio (WIN)
        if (playResult.totalWin > 0) {
          await tx.transaction.create({
            data: {
              wallet: { connect: { id: wallet.id } },
              game: { connect: { id: game.id } },
              type: TransactionType.WIN,
              amount: new Decimal(playResult.totalWin),
              description: `Prêmio (creditado em saldo real) no jogo ${game.name}`,
              serverSeed,
              serverSeedHash,
              clientSeed,
              nonce,
              // Armazena os detalhes da jogada para auditoria completa.
              metadata: {
                gridSymbols: playResult.gridSymbols,
                winningPaylines: playResult.winningPaylines,
              },
            },
          });
        }

        // --- LÓGICA DE BÔNUS ---
        // Se a aposta usou saldo de bônus, rastreia o progresso do rollover.
        if (bonusAmountDebited.gt(0)) {
          await this.trackBonusWagerUseCase.execute(
            tx,
            wallet.id,
            new Decimal(betAmount),
          );
        }

        return { playResult, finalWalletState: updatedWallet };
      },
    );

    // 6. Retornar o resultado formatado para o controller.
    return {
      ...playResult,
      wallet: {
        realBalance: finalWalletState.realBalance.toFixed(2),
        bonusBalance: finalWalletState.bonusBalance.toFixed(2),
      },
    };
  }
}
