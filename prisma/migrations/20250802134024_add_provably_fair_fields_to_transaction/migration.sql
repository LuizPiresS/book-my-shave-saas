-- AlterTable
ALTER TABLE "public"."transactions" ADD COLUMN     "client_seed" TEXT,
ADD COLUMN     "nonce" INTEGER,
ADD COLUMN     "server_seed" TEXT,
ADD COLUMN     "server_seed_hash" TEXT;
