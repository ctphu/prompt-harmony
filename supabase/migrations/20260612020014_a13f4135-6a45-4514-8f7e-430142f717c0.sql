DROP POLICY IF EXISTS "anyone can adjust vote_count" ON public.prompts;

CREATE OR REPLACE FUNCTION public.vote_prompt(prompt_id uuid, delta integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE new_count INTEGER;
BEGIN
  IF delta NOT IN (1, -1) THEN RAISE EXCEPTION 'invalid delta'; END IF;
  UPDATE public.prompts SET vote_count = GREATEST(0, vote_count + delta)
    WHERE id = prompt_id RETURNING vote_count INTO new_count;
  RETURN new_count;
END; $function$;

REVOKE ALL ON FUNCTION public.vote_prompt(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.vote_prompt(uuid, integer) TO anon, authenticated;