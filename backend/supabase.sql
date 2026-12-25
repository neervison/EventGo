-- EventGo en Supabase (alternativa de despliegue del backend).
-- Pegar completo en el editor SQL del proyecto Supabase y ejecutar.
-- Crea las tablas de eventos y asistencias con Row Level Security:
-- lectura pública de eventos, escritura solo del organizador dueño.
-- Las cuentas las maneja Supabase Auth (auth.users).

create table if not exists public.eventos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) >= 3),
  descripcion text not null check (char_length(descripcion) >= 10),
  inicio timestamptz not null,
  fin timestamptz not null check (fin > inicio),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  etiqueta text not null,
  categoria text not null check (categoria in ('cultura','deporte','tecnologia','social')),
  imagen_url text,
  organizador_id uuid not null references auth.users(id),
  asistentes integer not null default 0,
  actualizado_en timestamptz not null default now()
);

create table if not exists public.asistencias (
  evento_id uuid not null references public.eventos(id) on delete cascade,
  usuario_id uuid not null references auth.users(id),
  creado_en timestamptz not null default now(),
  primary key (evento_id, usuario_id)
);

alter table public.eventos enable row level security;
alter table public.asistencias enable row level security;

-- Eventos: cualquiera puede leer; solo el dueño crea, edita y elimina.
create policy "eventos lectura publica" on public.eventos
  for select using (true);
create policy "eventos crea el autenticado" on public.eventos
  for insert with check (auth.uid() = organizador_id);
create policy "eventos edita el dueno" on public.eventos
  for update using (auth.uid() = organizador_id);
create policy "eventos elimina el dueno" on public.eventos
  for delete using (auth.uid() = organizador_id);

-- Asistencias: cada usuario registra y ve solo las suyas.
create policy "asistencias propias" on public.asistencias
  for all using (auth.uid() = usuario_id) with check (auth.uid() = usuario_id);
