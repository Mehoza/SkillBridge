create extension if not exists "pgcrypto";

do $$
begin
  create type public.profile_role as enum (
    'client',
    'parent',
    'provider',
    'admin'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.provider_type as enum (
    'tutor',
    'freelancer',
    'both'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.service_type as enum (
    'tutoring',
    'project'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.skill_level as enum (
    'beginner',
    'intermediate',
    'advanced',
    'expert'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.request_status as enum (
    'new',
    'reviewing',
    'assigned',
    'quoted',
    'payment_pending',
    'confirmed',
    'in_progress',
    'delivered',
    'completed',
    'cancelled',
    'refunded',
    'disputed'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.assignment_status as enum (
    'proposed',
    'accepted',
    'confirmed',
    'completed',
    'cancelled'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.session_status as enum (
    'scheduled',
    'completed',
    'cancelled',
    'no_show'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.quote_status as enum (
    'draft',
    'sent',
    'accepted',
    'rejected',
    'expired'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.payment_status as enum (
    'pending',
    'paid',
    'refunded',
    'failed'
  );
exception when duplicate_object then null;
end $$;

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  clerk_user_id text unique,
  role public.profile_role not null default 'client',
  full_name text,
  email text unique,
  phone text,
  country text,
  timezone text default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.provider_profiles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  provider_type public.provider_type not null default 'both',
  headline text,
  bio text,
  skills text[] not null default '{}',
  languages text[] not null default '{}',
  timezone text default 'UTC',
  hourly_rate numeric(10, 2),
  currency char(3) not null default 'USD',
  project_rate_notes text,
  is_active boolean not null default true,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.service_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  type public.service_type not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.provider_skills (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles(id) on delete cascade,
  category_id uuid not null references public.service_categories(id) on delete cascade,
  skill_level public.skill_level not null default 'intermediate',
  notes text,
  created_at timestamptz not null default now(),
  unique(provider_id, category_id)
);

create table if not exists public.provider_availability (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles(id) on delete cascade,
  day_of_week smallint not null check (day_of_week >= 0 and day_of_week <= 6),
  start_time time not null,
  end_time time not null,
  timezone text not null default 'UTC',
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time)
);

create table if not exists public.tutoring_requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.profiles(id) on delete set null,
  contact_name text not null,
  contact_email text not null,
  contact_phone text,
  student_name text,
  student_age_band text,
  category_id uuid references public.service_categories(id) on delete set null,
  level text,
  learning_goal text not null,
  preferred_days text,
  preferred_times text,
  budget numeric(10, 2),
  currency char(3) not null default 'USD',
  status public.request_status not null default 'new',
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.profiles(id) on delete set null,
  contact_name text not null,
  contact_email text not null,
  contact_phone text,
  category_id uuid references public.service_categories(id) on delete set null,
  title text not null,
  description text not null,
  budget_min numeric(10, 2),
  budget_max numeric(10, 2),
  currency char(3) not null default 'USD',
  deadline date,
  file_urls text[] not null default '{}',
  status public.request_status not null default 'new',
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  request_type public.service_type not null,
  tutoring_request_id uuid references public.tutoring_requests(id) on delete cascade,
  project_request_id uuid references public.project_requests(id) on delete cascade,
  provider_id uuid not null references public.provider_profiles(id) on delete cascade,
  assigned_by_admin_id uuid references public.profiles(id) on delete set null,
  status public.assignment_status not null default 'proposed',
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (
      request_type = 'tutoring'
      and tutoring_request_id is not null
      and project_request_id is null
    )
    or
    (
      request_type = 'project'
      and project_request_id is not null
      and tutoring_request_id is null
    )
  )
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  tutoring_request_id uuid not null references public.tutoring_requests(id) on delete cascade,
  provider_id uuid not null references public.provider_profiles(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  meeting_link text,
  status public.session_status not null default 'scheduled',
  session_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table if not exists public.project_quotes (
  id uuid primary key default gen_random_uuid(),
  project_request_id uuid not null references public.project_requests(id) on delete cascade,
  provider_id uuid references public.provider_profiles(id) on delete set null,
  amount numeric(10, 2) not null check (amount >= 0),
  currency char(3) not null default 'USD',
  timeline_days integer check (timeline_days > 0),
  included_revisions integer not null default 1 check (included_revisions >= 0),
  quote_notes text,
  status public.quote_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.profiles(id) on delete set null,
  request_type public.service_type not null,
  tutoring_request_id uuid references public.tutoring_requests(id) on delete set null,
  project_request_id uuid references public.project_requests(id) on delete set null,
  amount numeric(10, 2) not null check (amount >= 0),
  currency char(3) not null default 'USD',
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  status public.payment_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (
      request_type = 'tutoring'
      and tutoring_request_id is not null
      and project_request_id is null
    )
    or
    (
      request_type = 'project'
      and project_request_id is not null
      and tutoring_request_id is null
    )
  )
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.profiles(id) on delete set null,
  provider_id uuid references public.provider_profiles(id) on delete set null,
  request_type public.service_type not null,
  tutoring_request_id uuid references public.tutoring_requests(id) on delete cascade,
  project_request_id uuid references public.project_requests(id) on delete cascade,
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  check (
    (
      request_type = 'tutoring'
      and tutoring_request_id is not null
      and project_request_id is null
    )
    or
    (
      request_type = 'project'
      and project_request_id is not null
      and tutoring_request_id is null
    )
  )
);

create index if not exists profiles_clerk_user_id_idx
on public.profiles(clerk_user_id);

create index if not exists profiles_email_idx
on public.profiles(email);

create index if not exists provider_profiles_profile_id_idx
on public.provider_profiles(profile_id);

create index if not exists service_categories_type_idx
on public.service_categories(type);

create index if not exists service_categories_slug_idx
on public.service_categories(slug);

create index if not exists tutoring_requests_status_idx
on public.tutoring_requests(status);

create index if not exists tutoring_requests_created_at_idx
on public.tutoring_requests(created_at desc);

create index if not exists project_requests_status_idx
on public.project_requests(status);

create index if not exists project_requests_created_at_idx
on public.project_requests(created_at desc);

create index if not exists assignments_provider_id_idx
on public.assignments(provider_id);

create index if not exists sessions_provider_id_idx
on public.sessions(provider_id);

create index if not exists sessions_starts_at_idx
on public.sessions(starts_at);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_provider_profiles_updated_at on public.provider_profiles;
create trigger set_provider_profiles_updated_at
before update on public.provider_profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_service_categories_updated_at on public.service_categories;
create trigger set_service_categories_updated_at
before update on public.service_categories
for each row execute function public.set_updated_at();

drop trigger if exists set_provider_availability_updated_at on public.provider_availability;
create trigger set_provider_availability_updated_at
before update on public.provider_availability
for each row execute function public.set_updated_at();

drop trigger if exists set_tutoring_requests_updated_at on public.tutoring_requests;
create trigger set_tutoring_requests_updated_at
before update on public.tutoring_requests
for each row execute function public.set_updated_at();

drop trigger if exists set_project_requests_updated_at on public.project_requests;
create trigger set_project_requests_updated_at
before update on public.project_requests
for each row execute function public.set_updated_at();

drop trigger if exists set_assignments_updated_at on public.assignments;
create trigger set_assignments_updated_at
before update on public.assignments
for each row execute function public.set_updated_at();

drop trigger if exists set_sessions_updated_at on public.sessions;
create trigger set_sessions_updated_at
before update on public.sessions
for each row execute function public.set_updated_at();

drop trigger if exists set_project_quotes_updated_at on public.project_quotes;
create trigger set_project_quotes_updated_at
before update on public.project_quotes
for each row execute function public.set_updated_at();

drop trigger if exists set_payments_updated_at on public.payments;
create trigger set_payments_updated_at
before update on public.payments
for each row execute function public.set_updated_at();

insert into public.service_categories (name, slug, type, description)
values
  (
    'Adobe Photoshop / Illustrator',
    'adobe',
    'tutoring',
    'Tutoring for Photoshop, Illustrator, and beginner-to-advanced Adobe design workflows.'
  ),
  (
    'Python / AI Basics',
    'coding-ai',
    'tutoring',
    'Tutoring for Python, AI tools, prompts, automation, and beginner machine learning concepts.'
  ),
  (
    'Data Science Basics',
    'data-science',
    'tutoring',
    'Tutoring for data analysis, statistics, Python notebooks, dashboards, and data science fundamentals.'
  ),
  (
    'Full-Stack Web Development',
    'full-stack',
    'tutoring',
    'Tutoring for HTML, CSS, JavaScript, React, Next.js, APIs, databases, and deployment.'
  ),
  (
    'High School Math / Science',
    'school-support',
    'tutoring',
    'School support for math, science, study skills, and guided academic help.'
  ),
  (
    'Graphic Design',
    'graphic-design',
    'project',
    'Freelance design projects including brand assets, posters, social media graphics, and visual layouts.'
  ),
  (
    'Video Editing',
    'video-editing',
    'project',
    'Freelance video editing for short-form content, YouTube, reels, presentations, and promos.'
  ),
  (
    'Website Development',
    'web-development',
    'project',
    'Freelance website and landing page development for businesses, creators, and students.'
  ),
  (
    'AI Automation',
    'ai-automation',
    'project',
    'Freelance AI automation, chatbot prototypes, workflow automation, and AI tool setup.'
  ),
  (
    'Data Analysis',
    'data-analysis',
    'project',
    'Freelance data cleaning, analysis, reporting, spreadsheet work, and insights.'
  ),
  (
    'Dashboards',
    'dashboards',
    'project',
    'Freelance dashboards using tools like Excel, Power BI, Tableau, Python, or web dashboards.'
  )
on conflict (slug)
do update set
  name = excluded.name,
  type = excluded.type,
  description = excluded.description,
  is_active = true,
  updated_at = now();

alter table public.profiles enable row level security;
alter table public.provider_profiles enable row level security;
alter table public.service_categories enable row level security;
alter table public.provider_skills enable row level security;
alter table public.provider_availability enable row level security;
alter table public.tutoring_requests enable row level security;
alter table public.project_requests enable row level security;
alter table public.assignments enable row level security;
alter table public.sessions enable row level security;
alter table public.project_quotes enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;