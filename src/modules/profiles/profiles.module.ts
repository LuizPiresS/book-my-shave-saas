import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma/prisma.module';
import { UpdateUserProfileUseCase } from './application/use-cases/update-user-profile.usecase';
import { ProfilesController } from './presentation/http/controllers/profiles.controller';

@Module({
  imports: [PrismaModule],
  controllers: [ProfilesController],
  providers: [UpdateUserProfileUseCase],
})
export class ProfilesModule {}