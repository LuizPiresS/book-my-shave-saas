import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { CalculateCommissionsUseCase } from '../use-cases/calculate-commissions/calculate-commissions.usecase';

@Injectable()
export class CommissionScheduler {
  private readonly logger = new Logger(CommissionScheduler.name);

  constructor(
    private readonly calculateCommissionsUseCase: CalculateCommissionsUseCase,
  ) {}

  /**
   * Este cron job roda às 00:05 do primeiro dia de cada mês.
   * Ele calcula as comissões referentes ao mês anterior completo.
   */
  // Cron para rodar "às 00:05 do dia 1 de cada mês"
  // Formato: (minuto hora dia-do-mês mês dia-da-semana)
  @Cron('5 0 1 * *', { name: 'calculate_monthly_commissions' })
  async handleMonthlyCommissionCalculation() {
    this.logger.log('Disparando o job mensal de cálculo de comissões...');

    const today = new Date();
    // Define o início do mês anterior
    const startDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    // Define o fim do mês anterior (início do mês atual)
    const endDate = new Date(today.getFullYear(), today.getMonth(), 1);

    try {
      await this.calculateCommissionsUseCase.execute(startDate, endDate);
    } catch (error) {
      this.logger.error('Falha ao executar o cálculo de comissões.', error.stack);
    }
  }
}