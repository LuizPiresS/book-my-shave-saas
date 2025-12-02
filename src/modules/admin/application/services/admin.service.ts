import { Injectable } from '@nestjs/common';
import { GetDashboardStatsUseCase } from '../use-cases/get-dashboard-stats/get-dashboard-stats.usecase';

@Injectable()
export class AdminService {
  constructor(
    private readonly getDashboardStatsUseCase: GetDashboardStatsUseCase,
  ) {}

  getDashboardStats() {
    return this.getDashboardStatsUseCase.execute();
  }
}
