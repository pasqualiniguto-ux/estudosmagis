REVOKE ALL ON public.exam_subject_results FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.exam_subject_results TO authenticated;
GRANT ALL ON public.exam_subject_results TO service_role;