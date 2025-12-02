import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma/prisma.module';
import { PaymentGatewayModule } from '../../shared/gateways/payment/payment-gateway.module';
import { CreatePixDepositUseCase } from './application/use-cases/create-pix-deposit.usecase';
import { DepositsController } from './presentation/http/controllers/deposits.controller';
import { ConfirmDepositUseCase } from './application/use-cases/confirm-deposit.usecase';
import { HandlePaymentWebhookUseCase } from './application/use-cases/handle-payment-webhook.usecase';
import { ListMyDepositsUseCase } from './application/use-cases/list-my-deposits.usecase';
import { WithdrawalsModule } from '../withdrawals/withdrawals.module';

@Module({
  imports: [
    PrismaModule,
    PaymentGatewayModule, // Para ter acesso ao IPaymentGateway
    WithdrawalsModule,
  ],
  controllers: [DepositsController],
  providers: [
    CreatePixDepositUseCase,
    ConfirmDepositUseCase,
    HandlePaymentWebhookUseCase,
    ListMyDepositsUseCase, // Adiciona o UseCase que estava faltando
  ],
})
export class DepositsModule {}
