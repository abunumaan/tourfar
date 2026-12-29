CREATE TABLE "SyncCursor" (
  "id" TEXT NOT NULL,
  "lastPulledAt" TIMESTAMP(3) NOT NULL DEFAULT '1970-01-01 00:00:00',
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SyncCursor_pkey" PRIMARY KEY ("id")
);
