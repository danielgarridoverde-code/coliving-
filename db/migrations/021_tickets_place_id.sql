-- Operations/Tickets becomes the first consumer of places (Migration 020,
-- D7-D16 Facility Model). Mirrors the existing tickets.room_id pattern:
-- nullable FK, indexed for per-place ticket history.

ALTER TABLE tickets ADD COLUMN place_id UUID REFERENCES places(id);
CREATE INDEX idx_tickets_place ON tickets(place_id);
