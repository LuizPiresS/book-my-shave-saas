import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
  BadRequestException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Decimal } from '@prisma/client/runtime/library';
import { RequestWithdrawalDto } from '../../../presentation/http/dtos/request-withdrawal.dto';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import { TransactionType } from '@prisma/client';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';

@Injectable()
export class RequestWithdrawalUseCase {
  // A injeção do IWalletRepository foi removida pois não estava sendo utilizada.
  // O PrismaService é injetado diretamente para orquestrar a transação,
  // o que é uma abordagem adequada para Casos de Uso complexos.
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('withdrawal-queue') private readonly withdrawalQueue: Queue,
  ) {}

  async execute(userId: string, dto: RequestWithdrawalDto): Promise<void> {
    const withdrawalAmount = new Decimal(dto.amount);

    // A lógica de saque é crítica e deve ser atômica.
    await this.prisma.$transaction(async (tx) => {
      // 1. Buscar a carteira do usuário
      // Usamos `findUniqueOrThrow` para simplificar a verificação de existência.
      const wallet = await tx.wallet
        .findUniqueOrThrow({
          where: { userId },
        })
        .catch(() => {
          // Captura o erro do Prisma para lançar uma exceção HTTP mais amigável.
          throw new NotFoundException('Carteira não encontrada.');
        });

      // 2. Validar pré-condições de negócio
      if (!wallet.withdrawalPassword) {
        // Usamos UnprocessableEntityException pois é uma falha de pré-condição de negócio.
        throw new UnprocessableEntityException(
          'Você precisa definir uma senha de saque antes de solicitar um.',
        );
      }
      if (!wallet.pixKey || !wallet.pixKeyType) {
        throw new UnprocessableEntityException(
          'Você precisa definir uma chave PIX antes de solicitar um saque.',
        );
      }

      // 3. Validar a senha de saque
      const isPasswordValid = await bcrypt.compare(
        dto.withdrawalPassword,
        wallet.withdrawalPassword,
      );
      if (!isPasswordValid) {
        throw new UnauthorizedException('Senha de saque incorreta.');
      }

      // 4. Validações de valor
      const MINIMUM_WITHDRAWAL = 50; // Exemplo: R$ 50,00. Pode vir do .env
      if (withdrawalAmount.lt(MINIMUM_WITHDRAWAL)) {
        throw new BadRequestException(
          `O valor mínimo para saque é de R$ ${MINIMUM_WITHDRAWAL.toFixed(2)}.`,
        );
      }
      if (wallet.realBalance.lt(withdrawalAmount)) {
        throw new UnprocessableEntityException(
          'Saldo real insuficiente para este saque.',
        );
      }

      // 5. Verificar e tratar bônus ativo (REGRA DE NEGÓCIO PRINCIPAL)
      const activeBonus = await tx.activeBonus.findUnique({
        where: { walletId: wallet.id, status: 'ACTIVE' },
      });

      if (activeBonus) {
        const bonusBalanceBeforeForfeit = wallet.bonusBalance;

        // Marca o bônus como 'FORFEITED'.
        await tx.activeBonus.update({
          where: { id: activeBonus.id },
          data: { status: 'FORFEITED' },
        });

        // Registra uma transação para a perda do bônus, se houver saldo.
        if (bonusBalanceBeforeForfeit.gt(0)) {
          await tx.transaction.create({
            data: {
              walletId: wallet.id,
              type: TransactionType.BONUS_FORFEIT,
              amount: bonusBalanceBeforeForfeit,
              description: `Saldo de bônus perdido devido a saque com bônus ativo.`,
            },
          });
        }
      }

      // 6. RESERVAR o valor do saldo real e zerar o bônus (se houver)
      await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          // Move o valor do saldo real para o saldo bloqueado.
          realBalance: { decrement: withdrawalAmount },
          withdrawalLockedBalance: { increment: withdrawalAmount },
          // Zera o bônus se um saque for feito com um bônus ativo
          ...(activeBonus && { bonusBalance: 0 }),
        },
      });

      // 7. Registrar a transação de saque no livro-razão
      const withdrawalTransaction = await tx.transaction.create({
        data: {
          walletId: wallet.id,
          type: TransactionType.WITHDRAWAL,
          amount: withdrawalAmount,
          description: `Solicitação de saque de R$ ${withdrawalAmount.toFixed(2)}`,
          metadata: {
            status: 'PROCESSING', // O status agora é 'processando'
            pixKeyType: wallet.pixKeyType,
            pixKey: wallet.pixKey,
            requestedAt: new Date().toISOString(),
          },
        },
      });

      // 8. Dispara o job para processar o pagamento em segundo plano.
      await this.withdrawalQueue.add('process-withdrawal', {
        transactionId: withdrawalTransaction.id,
      });
    });
  }
}
