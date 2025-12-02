/*
  Warnings:

  - A unique constraint covering the columns `[gateway_charge_id]` on the table `transactions` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "public"."TransactionType" ADD VALUE 'BONUS_FORFEIT';

-- AlterTable
ALTER TABLE "public"."transactions" ADD COLUMN     "gateway_charge_id" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "transactions_gateway_charge_id_key" ON "public"."transactions"("gateway_charge_id");
