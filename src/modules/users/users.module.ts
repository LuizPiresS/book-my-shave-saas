import { forwardRef, Module } from '@nestjs/common';
import { UsersController } from './presentation/http/controllers/users.controller';
import { UserService } from './application/services/users.service';
import { CreateUserUseCase } from './application/use-cases/create-user/create-user.usecase';
import { ActivateUserUseCase } from './application/use-cases/activate-user/activate-user.usecase';
import { ResendActivationEmailUseCase } from './application/use-cases/resend-activation-email/resend-activation-email.usecase';
import { USER_REPOSITORY_TOKEN } from './domain/repositories/user.repository.interface';
import { UserRepository } from './infrastructure/repositories/user.repository';
import { RolesModule } from '../roles/roles.module';
import { NotificationsModule } from '../../shared/notifications/notifications.module';
import { AffiliatesModule } from '../affiliates/affiliates.module';

@Module({
  imports: [
    RolesModule,
    NotificationsModule,
    forwardRef(() => AffiliatesModule), // Usa forwardRef para quebrar a dependência circular
  ],
  controllers: [UsersController],
  providers: [
    UserService,
    CreateUserUseCase,
    ActivateUserUseCase,
    ResendActivationEmailUseCase,
    {
      provide: USER_REPOSITORY_TOKEN,
      useClass: UserRepository,
    },
  ],
  exports: [
    UserService,
    USER_REPOSITORY_TOKEN, // Exporta o repositório para ser usado em outros módulos
  ],
})
export class UsersModule {}
