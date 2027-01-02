-- AlterTable
ALTER TABLE "Keep" ADD COLUMN     "isPublic" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "Keep_userId_idx" ON "Keep"("userId");

