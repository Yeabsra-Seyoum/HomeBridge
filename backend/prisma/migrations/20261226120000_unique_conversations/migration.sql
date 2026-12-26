-- One conversation per buyer, agent and listing (FR-024). Existing duplicates
-- are merged into the oldest one first, so no message is lost.
CREATE TEMP TABLE "duplicate_conversations" AS
SELECT "id", "keepId", "updatedAt"
FROM (
    SELECT "id", "updatedAt",
        FIRST_VALUE("id") OVER (
            PARTITION BY "buyerId", "agentId", "listingId"
            ORDER BY "createdAt", "id"
        ) AS "keepId"
    FROM "conversations"
    WHERE "listingId" IS NOT NULL
) AS "ranked"
WHERE "id" <> "keepId";

UPDATE "messages"
SET "conversationId" = "duplicate_conversations"."keepId"
FROM "duplicate_conversations"
WHERE "messages"."conversationId" = "duplicate_conversations"."id";

UPDATE "conversations"
SET "updatedAt" = GREATEST("conversations"."updatedAt", "latest"."updatedAt")
FROM (
    SELECT "keepId", MAX("updatedAt") AS "updatedAt"
    FROM "duplicate_conversations"
    GROUP BY "keepId"
) AS "latest"
WHERE "conversations"."id" = "latest"."keepId";

DELETE FROM "conversations"
WHERE "id" IN (SELECT "id" FROM "duplicate_conversations");

DROP TABLE "duplicate_conversations";

-- CreateIndex
CREATE UNIQUE INDEX "conversations_buyerId_agentId_listingId_key" ON "conversations"("buyerId", "agentId", "listingId");
