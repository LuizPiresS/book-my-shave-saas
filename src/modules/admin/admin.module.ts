import { Module } from '@nestjs/common';
import { AdminController } from './presentation/http/controllers/admin.controller';
import { AdminService } from './application/services/admin.service';
import { GetDashboardStatsUseCase } from './application/use-cases/get-dashboard-stats/get-dashboard-stats.usecase';
import { PrismaModule } from '../../infrastructure/database/prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [AdminController],
  providers: [AdminService, GetDashboardStatsUseCase],
})
export class AdminModule {}
