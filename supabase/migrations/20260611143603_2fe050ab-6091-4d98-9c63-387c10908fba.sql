
-- profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles readable by all" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "users insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- categories
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  icon TEXT,
  color TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "categories readable by all" ON public.categories FOR SELECT USING (true);

-- prompts
CREATE TABLE public.prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  content TEXT NOT NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name TEXT,
  tags TEXT[] DEFAULT '{}',
  vote_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.prompts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.prompts TO authenticated;
GRANT ALL ON public.prompts TO service_role;
ALTER TABLE public.prompts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "prompts readable by all" ON public.prompts FOR SELECT USING (true);
CREATE POLICY "anyone can submit prompt" ON public.prompts FOR INSERT WITH CHECK (
  (auth.uid() IS NULL AND user_id IS NULL) OR (auth.uid() = user_id)
);
CREATE POLICY "owners update own prompts" ON public.prompts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "owners delete own prompts" ON public.prompts FOR DELETE USING (auth.uid() = user_id);

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER prompts_touch_updated_at BEFORE UPDATE ON public.prompts
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- vote RPC (anyone can call)
CREATE OR REPLACE FUNCTION public.vote_prompt(prompt_id UUID, delta INTEGER)
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE new_count INTEGER;
BEGIN
  IF delta NOT IN (1, -1) THEN RAISE EXCEPTION 'invalid delta'; END IF;
  UPDATE public.prompts SET vote_count = GREATEST(0, vote_count + delta)
    WHERE id = prompt_id RETURNING vote_count INTO new_count;
  RETURN new_count;
END; $$;
GRANT EXECUTE ON FUNCTION public.vote_prompt(UUID, INTEGER) TO anon, authenticated;

-- seed categories
INSERT INTO public.categories (name, slug, description, icon, color) VALUES
  ('Writing', 'writing', 'Content, copywriting, storytelling', 'PenLine', '#f97316'),
  ('Coding', 'coding', 'Programming, debugging, architecture', 'Code2', '#db2777'),
  ('Marketing', 'marketing', 'Ads, SEO, social media', 'Megaphone', '#a855f7'),
  ('Design', 'design', 'UX, UI, branding', 'Palette', '#06b6d4'),
  ('Business', 'business', 'Strategy, analysis, productivity', 'Briefcase', '#10b981'),
  ('Education', 'education', 'Learning, teaching, tutoring', 'GraduationCap', '#eab308'),
  ('Creative', 'creative', 'Art, music, ideation', 'Sparkles', '#ec4899'),
  ('Productivity', 'productivity', 'Tasks, planning, workflows', 'Zap', '#3b82f6');
