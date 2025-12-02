import { Inject, Injectable, Logger } from '@nestjs/common';
import { TransactionType } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import {
  AFFILIATE_REPOSITORY_TOKEN,
  IAffiliateRepository,
} from '../../../domain/repositories/affiliate.repository.interface';

@Injectable()
export class CalculateCommissionsUseCase {
  private readonly logger = new Logger(CalculateCommissionsUseCase.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(AFFILIATE_REPOSITORY_TOKEN)
    private readonly affiliateRepository: IAffiliateRepository,
  ) {}

  /**
   * Calcula e salva os relatórios de comissão para um determinado período.
   * @param startDate - A data de início do período.
   * @param endDate - A data de fim do período.
   */
  async execute(startDate: Date, endDate: Date): Promise<void> {
    this.logger.log(
      `Iniciando cálculo de comissões para o período: ${startDate.toISOString()} a ${endDate.toISOString()}`,
    );

    const affiliates =
      await this.affiliateRepository.findAllWithReferredUsers();

    if (affiliates.length === 0) {
      this.logger.log('Nenhum afiliado ativo encontrado. Finalizando.');
      return;
    }

    for (const affiliate of affiliates) {
      const referredUserIds = affiliate.referredUsers.map((user) => user.id);

      if (referredUserIds.length === 0) {
        continue; // Pula para o próximo afiliado se não houver indicados.
      }

      // 1. Calcular o total de apostas com dinheiro REAL
      const realBetsResult = await this.prisma.transaction.aggregate({
        _sum: { amount: true },
        where: {
          wallet: { userId: { in: referredUserIds } },
          createdAt: { gte: startDate, lt: endDate },
          type: TransactionType.BET,
          description: { contains: '(saldo real)' }, // Filtra apostas de saldo real
        },
      });
      const totalRealBets = realBetsResult._sum.amount ?? new Decimal(0);

      // 2. Calcular o total de prêmios (ganhos)
      const winsResult = await this.prisma.transaction.aggregate({
        _sum: { amount: true },
        where: {
          wallet: { userId: { in: referredUserIds } },
          createdAt: { gte: startDate, lt: endDate },
          type: TransactionType.WIN,
        },
      });
      const totalWins = winsResult._sum.amount ?? new Decimal(0);

      // 3. Calcular o custo dos bônus concedidos aos jogadores indicados no período
      const bonusCostResult = await this.prisma.transaction.aggregate({
        _sum: { amount: true },
        where: {
          wallet: { userId: { in: referredUserIds } },
          createdAt: { gte: startDate, lt: endDate },
          type: TransactionType.BONUS, // Transações de concessão de bônus
        },
      });
      const bonusCost = bonusCostResult._sum.amount ?? new Decimal(0);

      // 4. Calcular o GGR (Gross Gaming Revenue) e NGR (Net Gaming Revenue)
      // GGR é a receita bruta das apostas com dinheiro real.
      const grossGamingRevenue = totalRealBets.sub(totalWins);

      // NGR é a receita líquida, deduzindo os custos de marketing (bônus).
      const fees = new Decimal(0); // Placeholder para outras taxas
      const netGamingRevenue = grossGamingRevenue.sub(bonusCost).sub(fees);

      // 5. Calcula a comissão (não pode ser negativa)
      const commissionableNGR = Decimal.max(0, netGamingRevenue);
      const commissionEarned = commissionableNGR.mul(affiliate.commissionRate);

      // 6. Salva o relatório de comissão no banco de dados.
      // Para transparência, calculamos o total de apostas (real + bônus) para salvar no relatório.
      const totalBetsResult = await this.prisma.transaction.aggregate({
        _sum: { amount: true },
        where: {
          wallet: { userId: { in: referredUserIds } },
          createdAt: { gte: startDate, lt: endDate },
          type: TransactionType.BET,
        },
      });
      const totalBets = totalBetsResult._sum.amount ?? new Decimal(0);

      await this.prisma.commissionReport.create({
        data: {
          affiliateId: affiliate.id,
          startDate,
          endDate,
          totalBets, // Salva o total de apostas (real + bônus)
          totalWins,
          grossGamingRevenue,
          bonusCost, // Salva o custo do bônus calculado
          fees,
          netGamingRevenue,
          commissionRate: affiliate.commissionRate,
          commissionEarned,
        },
      });

      this.logger.log(
        `Relatório de comissão gerado para o afiliado ${affiliate.id}. NGR: ${netGamingRevenue.toFixed(2)}, Comissão: ${commissionEarned.toFixed(2)}`,
      );
    }

    this.logger.log('Cálculo de comissões finalizado com sucesso.');
  }
}
