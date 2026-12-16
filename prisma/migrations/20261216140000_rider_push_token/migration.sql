-- AlterTable
ALTER TABLE "riders" ADD COLUMN "pushToken" VARCHAR(255),
ADD COLUMN "promoNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE UNIQUE INDEX "riders_pushToken_key" ON "riders"("pushToken");
