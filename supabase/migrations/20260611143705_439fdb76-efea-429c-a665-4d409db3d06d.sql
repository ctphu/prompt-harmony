
CREATE OR REPLACE FUNCTION public.vote_prompt(prompt_id UUID, delta INTEGER)
RETURNS INTEGER LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE new_count INTEGER;
BEGIN
  IF delta NOT IN (1, -1) THEN RAISE EXCEPTION 'invalid delta'; END IF;
  UPDATE public.prompts SET vote_count = GREATEST(0, vote_count + delta)
    WHERE id = prompt_id RETURNING vote_count INTO new_count;
  RETURN new_count;
END; $$;

GRANT UPDATE (vote_count) ON public.prompts TO anon, authenticated;

CREATE POLICY "anyone can adjust vote_count" ON public.prompts
  FOR UPDATE USING (true) WITH CHECK (true);
