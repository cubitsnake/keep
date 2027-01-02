-- CreateTable
CREATE TABLE "Tag" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KeepTag" (
    "keepId" INTEGER NOT NULL,
    "userId" TEXT NOT NULL,
    "tagId" INTEGER NOT NULL,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KeepTag_pkey" PRIMARY KEY ("keepId","userId","tagId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Tag_name_key" ON "Tag"("name");

-- CreateIndex
CREATE INDEX "KeepTag_userId_tagId_idx" ON "KeepTag"("userId", "tagId");

-- CreateIndex
CREATE INDEX "KeepTag_tagId_idx" ON "KeepTag"("tagId");

-- AddForeignKey
ALTER TABLE "KeepTag" ADD CONSTRAINT "KeepTag_keepId_fkey" FOREIGN KEY ("keepId") REFERENCES "Keep"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KeepTag" ADD CONSTRAINT "KeepTag_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KeepTag" ADD CONSTRAINT "KeepTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

