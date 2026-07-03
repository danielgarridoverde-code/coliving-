-- Kitchen/Laundry fairness engine: couple pairing, multi-block bookings, real resource rows.

ALTER TABLE residents ADD COLUMN IF NOT EXISTS partner_resident_id UUID REFERENCES residents(id);

ALTER TABLE reservations ADD COLUMN IF NOT EXISTS block_id TEXT;
ALTER TABLE reservations ADD COLUMN IF NOT EXISTS load_count INT NOT NULL DEFAULT 1;
ALTER TABLE reservations ADD COLUMN IF NOT EXISTS paired_reservation_id UUID REFERENCES reservations(id);

-- Seed the two shared resources for the single LoLô property (idempotent).
INSERT INTO shared_resources (company_id, property_id, name, type, status)
SELECT '928e76f4-932e-40db-9648-bdf8b57a0a4e', '1b2661d9-7a6d-4567-90f9-162e1aa97bd7', 'Cocina', 'KITCHEN', 'ACTIVE'
WHERE NOT EXISTS (
  SELECT 1 FROM shared_resources WHERE company_id = '928e76f4-932e-40db-9648-bdf8b57a0a4e' AND type = 'KITCHEN'
);

INSERT INTO shared_resources (company_id, property_id, name, type, status)
SELECT '928e76f4-932e-40db-9648-bdf8b57a0a4e', '1b2661d9-7a6d-4567-90f9-162e1aa97bd7', 'Lavandería', 'LAUNDRY', 'ACTIVE'
WHERE NOT EXISTS (
  SELECT 1 FROM shared_resources WHERE company_id = '928e76f4-932e-40db-9648-bdf8b57a0a4e' AND type = 'LAUNDRY'
);

-- Couple pairing: Rodolfo (room B) and Rodman (room E) share the weekly PRIME quota.
UPDATE residents SET partner_resident_id = 'ee60b7f2-9403-4e8e-9de4-19ab2d20995b' WHERE id = '2d33b598-54de-4e66-aac3-369d4ef7d025';
UPDATE residents SET partner_resident_id = '2d33b598-54de-4e66-aac3-369d4ef7d025' WHERE id = 'ee60b7f2-9403-4e8e-9de4-19ab2d20995b';
