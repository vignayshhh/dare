-- One optional private Storage image on a Truth card. Other Play cards use
-- their existing JSON payload, so no additional table or feed read is needed.
alter table public.truths add column if not exists photo_url text;
