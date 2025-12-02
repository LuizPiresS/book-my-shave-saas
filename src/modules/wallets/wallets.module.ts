import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { UsersModule } from '../users/users.module';

import { WalletsController } from './presentation/http/controllers/wallets.controller';
import { WalletsService } from './application/services/wallets.service';
import { WALLET_REPOSITORY_TOKEN } from './domain/repositories/wallet.repository.interface';
import { PrismaWalletRepository } from './infrastructure/repositories/wallet.repository';
import { PrismaModule } from '../../infrastructure/database/prisma/prisma.module';
import { TrackBonusWagerUseCase } from './application/use-cases/track-bonus-wager/track-bonus-wager.usecase';
import { RequestWithdrawalUseCase } from './application/use-cases/request-withdrawal/request-withdrawal.usecase';
import { FindUserWalletUseCase } from './application/use-cases/find-user-wallet/find-user-wallet.usecase';
import { GetUserWalletSummaryUseCase } from './application/use-cases/get-user-wallet-summary/get-user-wallet-summary.usecase';
import { UpdateUserWalletUseCase } from './application/use-cases/update-user-wallet/update-user-wallet.usecase';
import { SetWithdrawalPasswordUseCase } from './application/use-cases/set-withdrawal-password/set-withdrawal-password.usecase';
import { GrantBonusUseCase } from './application/use-cases/grant-bonus/grant-bonus.usecase';

@Module({
  imports: [
    PrismaModule,
    UsersModule, // Importa o UsersModule para que o IUserRepository fique disponível.
    // Registra a fila para que o RequestWithdrawalUseCase possa injetá-la.
    BullModule.registerQueue({
      name: 'withdrawal-queue',
    }),
  ],
  controllers: [WalletsController],
  providers: [
    // Adiciona o provedor do repositório, ligando a interface à implementação.
    // Isso resolve o erro de injeção de dependência.
    {
      provide: WALLET_REPOSITORY_TOKEN,
      useClass: PrismaWalletRepository,
    },
    // O WalletsService continua responsável por operações mais simples de CRUD e consulta.
    WalletsService,
    // Casos de uso para lógicas de negócio complexas, agora todos providos pelo módulo.
    RequestWithdrawalUseCase,
    TrackBonusWagerUseCase,
    FindUserWalletUseCase,
    GetUserWalletSummaryUseCase,
    UpdateUserWalletUseCase,
    SetWithdrawalPasswordUseCase,
    GrantBonusUseCase,
  ],
  // Exporta o serviço e o caso de uso para que outros módulos (como o GameEngine) possam utilizá-los.
  exports: [WalletsService, TrackBonusWagerUseCase],
})
export class WalletsModule {}
