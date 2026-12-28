-- Legacy local installations required an anonymous_id for each user registry row.
-- Identified users may exist before their first anonymous event.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='anonymous_id') THEN
    ALTER TABLE public.users ALTER COLUMN anonymous_id DROP NOT NULL;
  END IF;
END $$;