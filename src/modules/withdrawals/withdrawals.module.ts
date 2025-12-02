import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../../infrastructure/database/prisma/prisma.module';
import { PaymentGatewayModule } from '../../shared/gateways/payment/payment-gateway.module';
import { AuthorizeWithdrawalUseCase } from './application/use-cases/authorize-withdrawal.usecase';
import { CompleteWithdrawalUseCase } from './application/use-cases/complete-withdrawal.usecase';
import { FailWithdrawalUseCase } from './application/use-cases/fail-withdrawal.usecase';
import { WithdrawalProcessor } from './infrastructure/jobs/withdrawal.processor';
import { WithdrawalsWebhookController } from './presentation/http/controllers/withdrawals-webhook.controller';

/**
 * Módulo responsável por processar os saques em segundo plano.
 * Ele escuta a fila 'withdrawal-queue' e utiliza o WithdrawalProcessor
 * para interagir com o gateway de pagamento e atualizar o banco de dados.
 */
@Module({
  imports: [
    // Conecta este módulo à fila de saques para que o processor possa consumir os jobs.
    BullModule.registerQueue({ name: 'withdrawal-queue' }),
    // Importa os módulos necessários para as dependências do WithdrawalProcessor.
    PrismaModule,
    PaymentGatewayModule,
    ConfigModule, // Necessário para o AuthorizeWithdrawalUseCase ler o secret.
  ],
  controllers: [WithdrawalsWebhookController],
  // Declara o WithdrawalProcessor como um provedor deste módulo.
  // O NestJS irá instanciá-lo e registrar como um processador da fila do Bull.
  providers: [
    WithdrawalProcessor,
    AuthorizeWithdrawalUseCase,
    CompleteWithdrawalUseCase,
    FailWithdrawalUseCase,
  ],
  // Exporta os casos de uso para que o módulo de Depósitos possa injetá-los
  // no HandlePaymentWebhookUseCase.
  exports: [CompleteWithdrawalUseCase, FailWithdrawalUseCase],
})
export class WithdrawalsModule {}
