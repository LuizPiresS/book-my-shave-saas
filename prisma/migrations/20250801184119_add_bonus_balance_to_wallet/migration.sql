/*
  Warnings:

  - You are about to drop the column `balance` on the `wallets` table. All the data in the column will be lost.

*/
-- AlterEnum
ALTER TYPE "public"."TransactionType" ADD VALUE 'BONUS';

-- AlterTable
ALTER TABLE "public"."wallets" DROP COLUMN "balance",
ADD COLUMN     "bonus_balance" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
ADD COLUMN     "real_balance" DECIMAL(12,2) NOT NULL DEFAULT 0.00;
