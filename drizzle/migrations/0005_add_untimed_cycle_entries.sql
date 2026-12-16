ALTER TABLE public.cycle_entries
  ADD COLUMN is_untimed boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.cycle_entries.is_untimed IS 'When true, the cycle entry has no planned duration and its timer counts elapsed time.';