-- STAP 1 van 2: structuur van de database (tabellen, rechten, regels).
-- Plak dit in de SQL Editor van je nieuwe Supabase-project en klik op Run.
-- Samengesteld uit supabase/migrations/ en drizzle/migrations/.

-- ===== supabase/migrations/20260421114849_e8354d40-6398-4c0f-9de9-c0c496388a7f.sql =====
-- Enum for roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Levels and phases enums
CREATE TYPE public.level_key AS ENUM ('A1', 'A2', 'B1');
CREATE TYPE public.phase_key AS ENUM ('fase1', 'fase2', 'fase3');

-- Domains
CREATE TABLE public.domains (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Goals
CREATE TABLE public.goals (
  id TEXT PRIMARY KEY,
  domain_id TEXT NOT NULL REFERENCES public.domains(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Phase content
CREATE TABLE public.phase_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id TEXT NOT NULL REFERENCES public.goals(id) ON DELETE CASCADE,
  level public.level_key NOT NULL,
  phase public.phase_key NOT NULL,
  title TEXT,
  bullets JSONB NOT NULL DEFAULT '[]'::jsonb,
  examples JSONB NOT NULL DEFAULT '[]'::jsonb,
  weight INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (goal_id, level, phase)
);

-- User roles
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Security definer for role checks
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_domains_updated BEFORE UPDATE ON public.domains
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_goals_updated BEFORE UPDATE ON public.goals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_phase_content_updated BEFORE UPDATE ON public.phase_content
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS
ALTER TABLE public.domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phase_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Public read policies
CREATE POLICY "Public can read domains" ON public.domains FOR SELECT USING (true);
CREATE POLICY "Public can read goals" ON public.goals FOR SELECT USING (true);
CREATE POLICY "Public can read phase_content" ON public.phase_content FOR SELECT USING (true);

-- Admin write policies
CREATE POLICY "Admins manage domains" ON public.domains FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage goals" ON public.goals FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage phase_content" ON public.phase_content FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- user_roles policies
CREATE POLICY "Users see own roles" ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage roles" ON public.user_roles FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));


-- ===== supabase/migrations/20260421114900_cb960be8-900c-4ca7-ab39-b9c0b415927a.sql =====
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


-- ===== supabase/migrations/20260421120022_7952939b-12ad-4d37-9265-36773fc94310.sql =====


-- ===== supabase/migrations/20260506100837_f342b27d-bfe5-459b-b4c4-06c8f1e24af2.sql =====
CREATE TABLE public.goal_level_detail (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id text NOT NULL,
  level text NOT NULL,
  explanation text,
  examples jsonb NOT NULL DEFAULT '[]'::jsonb,
  exercises jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (goal_id, level)
);

ALTER TABLE public.goal_level_detail ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read goal_level_detail"
ON public.goal_level_detail FOR SELECT USING (true);

CREATE POLICY "Admins manage goal_level_detail"
ON public.goal_level_detail FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER set_goal_level_detail_updated_at
BEFORE UPDATE ON public.goal_level_detail
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ===== supabase/migrations/20260529174750_3b58860f-0b0b-46a3-91df-990795ee8637.sql =====
ALTER TYPE public.level_key ADD VALUE IF NOT EXISTS 'ALFA' BEFORE 'A1';

ALTER TABLE public.goal_level_detail
  ADD COLUMN IF NOT EXISTS explicit_contexts jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS implicit_contexts jsonb NOT NULL DEFAULT '[]'::jsonb;


-- ===== drizzle/migrations/0000_add_offering_to_goal_level_detail.sql =====
ALTER TABLE public.goal_level_detail ADD COLUMN IF NOT EXISTS offering text CHECK (offering IN ('expliciet','impliciet','beide'));

