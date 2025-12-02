import { Affiliate, Prisma } from '@prisma/client';

export const AFFILIATE_REPOSITORY_TOKEN = Symbol('IAffiliateRepository');

export interface IAffiliateRepository {
  create(data: Prisma.AffiliateCreateInput): Promise<Affiliate>;
  findByUserId(userId: string): Promise<Affiliate | null>;
  findByReferralCode(code: string): Promise<Affiliate | null>;
  findAllWithReferredUsers(): Promise<
    (Affiliate & { referredUsers: { id: string }[] })[]
  >;
}
