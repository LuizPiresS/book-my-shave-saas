/*
  Warnings:

  - A unique constraint covering the columns `[activation_token]` on the table `users` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "public"."users" ADD COLUMN     "activation_token" TEXT,
ADD COLUMN     "email_verified_at" TIMESTAMP(3),
ALTER COLUMN "isActive" SET DEFAULT false;

-- CreateIndex
CREATE UNIQUE INDEX "users_activation_token_key" ON "public"."users"("activation_token");
