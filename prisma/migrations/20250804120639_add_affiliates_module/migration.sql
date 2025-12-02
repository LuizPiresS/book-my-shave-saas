-- AlterTable
ALTER TABLE "public"."users" ADD COLUMN     "referred_by_id" UUID;

-- CreateTable
CREATE TABLE "public"."affiliates" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "referral_code" TEXT NOT NULL,
    "commission_rate" DECIMAL(5,4) NOT NULL DEFAULT 0.25,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "affiliates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."commission_reports" (
    "id" UUID NOT NULL,
    "affiliate_id" UUID NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,
    "total_bets" DECIMAL(12,2) NOT NULL,
    "total_wins" DECIMAL(12,2) NOT NULL,
    "gross_gaming_revenue" DECIMAL(12,2) NOT NULL,
    "bonus_cost" DECIMAL(12,2) NOT NULL,
    "fees" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "net_gaming_revenue" DECIMAL(12,2) NOT NULL,
    "commission_rate" DECIMAL(5,4) NOT NULL,
    "commission_earned" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commission_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "affiliates_user_id_key" ON "public"."affiliates"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "affiliates_referral_code_key" ON "public"."affiliates"("referral_code");

-- CreateIndex
CREATE INDEX "commission_reports_affiliate_id_idx" ON "public"."commission_reports"("affiliate_id");

-- CreateIndex
CREATE INDEX "users_referred_by_id_idx" ON "public"."users"("referred_by_id");
