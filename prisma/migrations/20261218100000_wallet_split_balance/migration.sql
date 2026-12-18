-- AlterTable
ALTER TABLE "wallets" ADD COLUMN "topupBalance" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "wallets" ADD COLUMN "referralBalance" INTEGER NOT NULL DEFAULT 0;

-- Backfill referral credits, then topup portion from old total
UPDATE "wallets" w SET "referralBalance" = COALESCE((
    SELECT SUM(l."amount") FROM "wallet_ledger" l
    WHERE l."walletId" = w."id" AND l."refType" = 'REFERRAL' AND l."type" = 'CREDIT'
), 0);
UPDATE "wallets" SET "topupBalance" = "balance" - "referralBalance";

-- AlterTable
ALTER TABLE "wallets" DROP COLUMN "balance";
