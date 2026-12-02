-- =====================================================================
-- Feira das Profissões 2026 · Configuração do Supabase (pode rodar de novo sem medo)
-- Cole em: Supabase > SQL Editor > New query > Run
-- =====================================================================

-- 1) Tabela -------------------------------------------------------------
create table if not exists public.midias (
  id          uuid primary key default gen_random_uuid(),
  tipo        text not null check (tipo in ('foto','video','youtube')),
  url         text not null,
  caminho     text,
  legenda     text,
  criado_em   timestamptz not null default now(),
  criado_por  uuid default auth.uid()
);

-- colunas usadas pelo design (se a tabela já existia de antes, só acrescenta)
alter table public.midias add column if not exists area      text;
alter table public.midias add column if not exists titulo    text;
alter table public.midias add column if not exists descricao text;

alter table public.midias drop constraint if exists midias_area_check;
alter table public.midias add constraint midias_area_check
  check (area is null or area in ('hardware','software','redes','eventos'));

create index if not exists midias_criado_em_idx on public.midias (criado_em desc);

-- 2) Segurança (RLS): todos VEEM; só usuários logados ENVIAM/APAGAM ------
alter table public.midias enable row level security;

drop policy if exists "midias_leitura_publica" on public.midias;
create policy "midias_leitura_publica" on public.midias
  for select to anon, authenticated using (true);

drop policy if exists "midias_insert_logado" on public.midias;
create policy "midias_insert_logado" on public.midias
  for insert to authenticated with check (true);

drop policy if exists "midias_delete_logado" on public.midias;
create policy "midias_delete_logado" on public.midias
  for delete to authenticated using (true);

-- 3) Bucket de arquivos (público para leitura, limite de 50 MB) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('galeria','galeria', true, 52428800,
  array['image/jpeg','image/png','image/webp','image/gif',
        'video/mp4','video/webm','video/ogg','video/quicktime'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "galeria_leitura_publica" on storage.objects;
create policy "galeria_leitura_publica" on storage.objects
  for select to anon, authenticated using (bucket_id = 'galeria');

drop policy if exists "galeria_upload_logado" on storage.objects;
create policy "galeria_upload_logado" on storage.objects
  for insert to authenticated with check (bucket_id = 'galeria');

drop policy if exists "galeria_delete_logado" on storage.objects;
create policy "galeria_delete_logado" on storage.objects
  for delete to authenticated using (bucket_id = 'galeria');
