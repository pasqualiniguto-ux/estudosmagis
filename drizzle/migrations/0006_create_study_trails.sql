CREATE TABLE public.study_trails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_trails TO authenticated;
GRANT ALL ON public.study_trails TO service_role;

ALTER TABLE public.study_trails ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own study trails"
ON public.study_trails
FOR ALL
TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK ((select auth.uid()) = user_id);

CREATE INDEX study_trails_user_id_sort_order_idx
ON public.study_trails (user_id, sort_order);

CREATE TABLE public.study_trail_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  trail_id uuid NOT NULL REFERENCES public.study_trails(id) ON DELETE CASCADE,
  task_number integer,
  subject text NOT NULL DEFAULT '',
  topic text NOT NULL,
  exercise text NOT NULL DEFAULT '',
  source_progress text NOT NULL DEFAULT '',
  done boolean NOT NULL DEFAULT false,
  completed_at timestamp with time zone,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_trail_tasks TO authenticated;
GRANT ALL ON public.study_trail_tasks TO service_role;

ALTER TABLE public.study_trail_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own study trail tasks"
ON public.study_trail_tasks
FOR ALL
TO authenticated
USING (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.study_trails
    WHERE study_trails.id = study_trail_tasks.trail_id
      AND study_trails.user_id = (select auth.uid())
  )
)
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.study_trails
    WHERE study_trails.id = study_trail_tasks.trail_id
      AND study_trails.user_id = (select auth.uid())
  )
);

CREATE INDEX study_trail_tasks_trail_id_sort_order_idx
ON public.study_trail_tasks (trail_id, sort_order);

CREATE INDEX study_trail_tasks_user_id_trail_id_sort_order_idx
ON public.study_trail_tasks (user_id, trail_id, sort_order);