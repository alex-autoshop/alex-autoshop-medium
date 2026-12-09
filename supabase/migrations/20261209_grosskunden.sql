-- ===========================================================================
-- Großkunden-Anfragen
--
-- NICHT automatisch und NICHT in der Produktion ausführen, solange Alex
-- die Migration nicht freigegeben hat. Liegt nur im Repo, damit sie mit
-- dem Pull Request mitkommt.
--
-- Einmal später im SQL-Editor: diesen Inhalt einfügen und ausführen.
-- Das setzt nichts von selbst an Kunden — b2b wird erst wahr, wenn ein
-- Admin die Funktion approve_grosskunden_anfrage aufruft.
-- Das Kunden-Tag im Shop hängt an einem separaten Schalter im Code und
-- wird von dieser Datei nicht gesetzt.
-- ===========================================================================

create table if not exists public.grosskunden_anfragen (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  email text not null,
  firma text not null,
  ansprechpartner text not null,
  telefon text not null,
  ust_idnr text not null,
  ust_land text not null,
  vies_name text,
  branche text not null check (branche in ('Lackierer', 'Werkstatt', 'Händler', 'Sonstiges')),
  liefer_strasse text not null,
  liefer_plz text not null,
  liefer_ort text not null,
  liefer_land text not null default 'DE' check (liefer_land = 'DE'),
  nachweis_name text,
  nachweis_pfad text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  entschieden_am timestamptz
);

create index if not exists grosskunden_anfragen_offen_idx
  on public.grosskunden_anfragen (created_at desc)
  where status = 'pending';

create index if not exists grosskunden_anfragen_email_idx
  on public.grosskunden_anfragen (email);

create index if not exists grosskunden_anfragen_user_idx
  on public.grosskunden_anfragen (user_id);

alter table public.grosskunden_anfragen enable row level security;

revoke all on public.grosskunden_anfragen from anon, public;
grant select on public.grosskunden_anfragen to authenticated;
grant all on public.grosskunden_anfragen to service_role;

drop policy if exists "grosskunden eigene anfrage" on public.grosskunden_anfragen;
create policy "grosskunden eigene anfrage"
  on public.grosskunden_anfragen
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "grosskunden admin liest" on public.grosskunden_anfragen;
create policy "grosskunden admin liest"
  on public.grosskunden_anfragen
  for select
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'rolle') = 'admin');

-- Palettenanfragen, auch solange kein Bestellentwurf erzeugt wird.
create table if not exists public.grosskunden_paletten (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  email text not null,
  plz text not null,
  positionen jsonb not null,
  entwurf boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists grosskunden_paletten_user_idx
  on public.grosskunden_paletten (user_id, created_at desc);

alter table public.grosskunden_paletten enable row level security;

revoke all on public.grosskunden_paletten from anon, public;
grant select on public.grosskunden_paletten to authenticated;
grant all on public.grosskunden_paletten to service_role;

drop policy if exists "grosskunden eigene palette" on public.grosskunden_paletten;
create policy "grosskunden eigene palette"
  on public.grosskunden_paletten
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "grosskunden admin palette" on public.grosskunden_paletten;
create policy "grosskunden admin palette"
  on public.grosskunden_paletten
  for select
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'rolle') = 'admin');

-- Nachweis nur für Admins lesbar, nicht öffentlich. Der Upload selbst läuft
-- mit dem Service-Key. Bucket fehlt? Dann bleibt der Nachweis in der Mail.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gewerbenachweis',
  'gewerbenachweis',
  false,
  5242880,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

drop policy if exists "gewerbenachweis admin liest" on storage.objects;
create policy "gewerbenachweis admin liest"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'gewerbenachweis'
    and (((select auth.jwt()) -> 'app_metadata' ->> 'rolle') = 'admin')
  );

create or replace function public.approve_grosskunden_anfrage(anfrage_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  r public.grosskunden_anfragen%rowtype;
  ziel uuid;
begin
  if not exists (
    select 1 from auth.users
    where id = auth.uid() and (raw_app_meta_data ->> 'rolle') = 'admin'
  ) then
    raise exception 'Nicht berechtigt';
  end if;

  select * into r from public.grosskunden_anfragen where id = anfrage_id;
  if not found then
    raise exception 'Anfrage nicht gefunden';
  end if;
  if r.status <> 'pending' then
    raise exception 'Anfrage ist nicht offen';
  end if;

  ziel := r.user_id;
  if ziel is null then
    select id into ziel from auth.users where lower(email) = lower(r.email) limit 1;
  end if;

  update public.grosskunden_anfragen
    set status = 'accepted',
        entschieden_am = now(),
        user_id = coalesce(user_id, ziel)
    where id = anfrage_id;

  if ziel is not null then
    update auth.users
      set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('b2b', true)
      where id = ziel;

    insert into public.messages (recipient, type, title, body)
    values (
      ziel,
      'system',
      'Großkunden-Konto freigeschaltet',
      'Dein Gewerbekonto ist freigegeben. Nettopreise und Staffeln siehst du nach dem nächsten Login unter Großkunden. Die erste Bestellung läuft per Vorkasse oder SEPA. Rechnung mit 14 Tagen Zahlungsziel gibt es für Stammkunden nach dieser Freigabe.'
    );
  end if;
end;
$$;

create or replace function public.decline_grosskunden_anfrage(anfrage_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  r public.grosskunden_anfragen%rowtype;
begin
  if not exists (
    select 1 from auth.users
    where id = auth.uid() and (raw_app_meta_data ->> 'rolle') = 'admin'
  ) then
    raise exception 'Nicht berechtigt';
  end if;

  select * into r from public.grosskunden_anfragen where id = anfrage_id;
  if not found then
    raise exception 'Anfrage nicht gefunden';
  end if;
  if r.status <> 'pending' then
    raise exception 'Anfrage ist nicht offen';
  end if;

  update public.grosskunden_anfragen
    set status = 'declined', entschieden_am = now()
    where id = anfrage_id;
end;
$$;

revoke all on function public.approve_grosskunden_anfrage(uuid) from public;
revoke all on function public.decline_grosskunden_anfrage(uuid) from public;
grant execute on function public.approve_grosskunden_anfrage(uuid) to authenticated;
grant execute on function public.decline_grosskunden_anfrage(uuid) to authenticated;
