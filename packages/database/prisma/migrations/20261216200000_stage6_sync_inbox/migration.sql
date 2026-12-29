CREATE TABLE "SyncInbox" (
  "id" UUID NOT NULL,
  "eventId" UUID NOT NULL,
  "originServerId" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId" UUID NOT NULL,
  "entityVersion" INTEGER NOT NULL,
  "occurredAt" TIMESTAMP(3) NOT NULL,
  "payload" JSONB NOT NULL,
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "processedAt" TIMESTAMP(3),
  "processingError" TEXT,
  CONSTRAINT "SyncInbox_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SyncInbox_eventId_key" ON "SyncInbox"("eventId");
CREATE INDEX "SyncInbox_processedAt_receivedAt_idx" ON "SyncInbox"("processedAt", "receivedAt");
CREATE INDEX "SyncInbox_originServerId_entityType_entityId_idx" ON "SyncInbox"("originServerId", "entityType", "entityId");
