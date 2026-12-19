/*
  Warnings:

  - Added the required column `baseFarePaise` to the `rate_charges` table without a default value. This is not possible if the table is not empty.
  - Added the required column `baseFarePaise` to the `rides` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "rate_charges" ADD COLUMN     "baseFarePaise" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "rides" ADD COLUMN     "baseFarePaise" INTEGER NOT NULL;
