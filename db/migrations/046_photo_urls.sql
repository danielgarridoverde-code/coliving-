-- Migration 046: Add photo_url to properties, rooms, residents
ALTER TABLE properties ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE rooms      ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE residents  ADD COLUMN IF NOT EXISTS photo_url TEXT;
