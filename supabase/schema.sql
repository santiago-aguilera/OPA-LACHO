-- Opa Lacho — base de datos para Supabase.
-- 1) Cambie 'CORREO_ADMIN@ejemplo.com' (2 veces) por el correo con el que creará su usuario administrador.
-- 2) Pegue todo en Supabase → SQL Editor → Run.

create table if not exists public.leads (
  id         bigint generated always as identity primary key,
  nombre     text not null check (char_length(nombre) between 1 and 100),
  whatsapp   text not null default '' check (char_length(whatsapp) <= 20),
  email      text not null default '' check (char_length(email) <= 255),
  empresa    text not null default '' check (char_length(empresa) <= 120),
  personas   int  check (personas between 1 and 100000),
  direccion  text not null default '' check (char_length(direccion) <= 200),
  interes    text not null default 'no_se' check (interes in ('cosecha1','cosecha2','oficina','comunidad','comprador','prueba','semanal','quincenal','no_se')),
  entrega    text not null default '' check (entrega in ('','feria','domicilio')),
  objetivos  text not null default '' check (char_length(objetivos) <= 200),
  feria      text not null default 'web' check (char_length(feria) <= 60),
  estado     text not null default 'nuevo' check (estado in ('nuevo','contactado','confirmado','pagado','descartado')),
  notas      text not null default '' check (char_length(notas) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.events (
  id         bigint generated always as identity primary key,
  session_id text not null check (char_length(session_id) between 1 and 64),
  event_name text not null check (char_length(event_name) between 1 and 64),
  properties jsonb not null default '{}'::jsonb check (pg_column_size(properties) < 4000),
  created_at timestamptz not null default now()
);

alter table public.leads  enable row level security;
alter table public.events enable row level security;

-- Cualquier visitante puede REGISTRARSE (insertar), pero no leer ni modificar nada.
drop policy if exists "visitantes registran" on public.leads;
create policy "visitantes registran" on public.leads for insert to anon
  with check (estado = 'nuevo' and notas = '');
drop policy if exists "visitantes eventos" on public.events;
create policy "visitantes eventos" on public.events for insert to anon with check (true);

-- Solo el administrador puede ver y actualizar.
drop policy if exists "admin lee" on public.leads;
create policy "admin lee" on public.leads for select to authenticated
  using ((auth.jwt() ->> 'email') = 'CORREO_ADMIN@ejemplo.com');
drop policy if exists "admin actualiza" on public.leads;
create policy "admin actualiza" on public.leads for update to authenticated
  using ((auth.jwt() ->> 'email') = 'CORREO_ADMIN@ejemplo.com')
  with check ((auth.jwt() ->> 'email') = 'CORREO_ADMIN@ejemplo.com');
drop policy if exists "admin lee eventos" on public.events;
create policy "admin lee eventos" on public.events for select to authenticated
  using ((auth.jwt() ->> 'email') = 'CORREO_ADMIN@ejemplo.com');

revoke all on public.leads, public.events from anon, authenticated;
grant insert on public.leads, public.events to anon;
grant select, update on public.leads to authenticated;
grant select on public.events to authenticated;
