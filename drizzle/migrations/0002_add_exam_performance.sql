ALTER TABLE public.exams
  ADD COLUMN kind text NOT NULL DEFAULT 'prova';

ALTER TABLE public.exams
  ADD CONSTRAINT exams_kind_check CHECK (kind IN ('prova', 'simulado'));

CREATE TABLE public.exam_subject_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  exam_id uuid NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  questions_total integer NOT NULL,
  questions_correct integer NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT exam_subject_results_unique UNIQUE (exam_id, subject_id),
  CONSTRAINT exam_subject_results_total_check CHECK (questions_total > 0),
  CONSTRAINT exam_subject_results_correct_check CHECK (questions_correct >= 0 AND questions_correct <= questions_total)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.exam_subject_results TO authenticated;
GRANT ALL ON public.exam_subject_results TO service_role;

ALTER TABLE public.exam_subject_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own exam results"
ON public.exam_subject_results
FOR ALL
TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK ((select auth.uid()) = user_id);

CREATE INDEX exam_subject_results_user_id_idx ON public.exam_subject_results (user_id);
CREATE INDEX exam_subject_results_subject_id_idx ON public.exam_subject_results (subject_id);

CREATE TRIGGER update_exam_subject_results_updated_at
BEFORE UPDATE ON public.exam_subject_results
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();