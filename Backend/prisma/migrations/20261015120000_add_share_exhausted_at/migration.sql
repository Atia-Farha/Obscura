-- Add exhaustedAt timestamp to Share so we can show "Exhausted N minutes ago"
-- in the dashboard list. Set on the same atomic UPDATE that flips status to
-- EXHAUSTED inside the consume service.

ALTER TABLE "Share" ADD COLUMN "exhaustedAt" TIMESTAMP(3);
