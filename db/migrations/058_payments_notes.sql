-- 058_payments_notes.sql
-- Fix: el self-report de pago del residente (POST /payments/self-report) inserta
-- en payments(..., notes, ...) pero la tabla no tenía columna `notes` en prod →
-- "column notes does not exist" → 500 Internal Server Error al confirmar el pago.
-- La columna guarda el marcador [SELF_REPORTED] + la referencia que escribe el
-- residente (ej. número de confirmación Zelle), útil para que el admin lo valide.

ALTER TABLE payments ADD COLUMN IF NOT EXISTS notes text;
