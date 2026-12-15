DROP POLICY "Users manage own exam results" ON public.exam_subject_results;

CREATE POLICY "Users manage own exam results"
ON public.exam_subject_results
FOR ALL
TO authenticated
USING (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.exams
    WHERE exams.id = exam_subject_results.exam_id
      AND exams.user_id = (select auth.uid())
  )
  AND EXISTS (
    SELECT 1 FROM public.subjects
    WHERE subjects.id = exam_subject_results.subject_id
      AND subjects.user_id = (select auth.uid())
  )
)
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.exams
    WHERE exams.id = exam_subject_results.exam_id
      AND exams.user_id = (select auth.uid())
  )
  AND EXISTS (
    SELECT 1 FROM public.subjects
    WHERE subjects.id = exam_subject_results.subject_id
      AND subjects.user_id = (select auth.uid())
  )
);