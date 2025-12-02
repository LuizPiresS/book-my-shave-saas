-- AlterTable
ALTER TABLE "public"."wallets" ADD COLUMN     "withdrawal_locked_balance" DECIMAL(12,2) NOT NULL DEFAULT 0.00;
