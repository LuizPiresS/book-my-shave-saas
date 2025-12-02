import { forwardRef, Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { NotificationsModule } from '../../shared/notifications/notifications.module';
import { AffiliatesController } from './presentation/http/controllers/affiliates.controller';
import { RegisterAffiliateUseCase } from './application/use-cases/register-affiliate/register-affiliate.usecase';
import { CalculateCommissionsUseCase } from './application/use-cases/calculate-commissions/calculate-commissions.usecase';
import { AFFILIATE_REPOSITORY_TOKEN } from './domain/repositories/affiliate.repository.interface';
import { AffiliateRepository } from './infrastructure/repositories/affiliate.repository';

@Module({
  imports: [
    forwardRef(() => UsersModule), // Usa forwardRef para quebrar a dependência circular
    NotificationsModule, // Importa o NotificationsModule para ter acesso ao IEmailService
  ],
  controllers: [AffiliatesController],
  providers: [
    RegisterAffiliateUseCase,
    CalculateCommissionsUseCase,
    {
      provide: AFFILIATE_REPOSITORY_TOKEN,
      useClass: AffiliateRepository,
    },
  ],
  exports: [AFFILIATE_REPOSITORY_TOKEN], // Exporta o repositório para ser usado em outros módulos, se necessário
})
export class AffiliatesModule {}
