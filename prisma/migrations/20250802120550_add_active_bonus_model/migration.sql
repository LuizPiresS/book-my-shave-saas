-- CreateEnum
CREATE TYPE "public"."BonusStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'EXPIRED', 'FORFEITED');

-- CreateTable
CREATE TABLE "public"."active_bonuses" (
    "id" UUID NOT NULL,
    "wallet_id" UUID NOT NULL,
    "initial_amount" DECIMAL(12,2) NOT NULL,
    "wager_requirement" DECIMAL(12,2) NOT NULL,
    "wagered_amount" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "status" "public"."BonusStatus" NOT NULL DEFAULT 'ACTIVE',
    "expires_at" TIMESTAMP(3) NOT NULL,
    "granted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "active_bonuses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "active_bonuses_wallet_id_key" ON "public"."active_bonuses"("wallet_id");
