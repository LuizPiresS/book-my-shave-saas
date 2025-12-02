import { Injectable } from '@nestjs/common';
import { Affiliate, Prisma } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service';
import { IAffiliateRepository } from '../../domain/repositories/affiliate.repository.interface';

@Injectable()
export class AffiliateRepository implements IAffiliateRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.AffiliateCreateInput): Promise<Affiliate> {
    return this.prisma.affiliate.create({ data });
  }

  findByUserId(userId: string): Promise<Affiliate | null> {
    return this.prisma.affiliate.findUnique({
      where: { userId },
    });
  }

  findByReferralCode(code: string): Promise<Affiliate | null> {
    return this.prisma.affiliate.findUnique({
      where: { referralCode: code },
    });
  }

  findAllWithReferredUsers(): Promise<
    (Affiliate & { referredUsers: { id: string }[] })[]
  > {
    return this.prisma.affiliate.findMany({
      where: { isActive: true },
      include: { referredUsers: { select: { id: true } } },
    });
  }
}
