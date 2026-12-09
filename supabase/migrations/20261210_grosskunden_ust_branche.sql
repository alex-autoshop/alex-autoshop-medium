-- ===========================================================================
-- Großkunden-Anfragen: USt-IdNr. optional, Branche entfällt
--
-- NICHT ausführen aus diesem Arbeitslauf. Nicht über die Supabase-API,
-- nicht im SQL-Editor, solange niemand die Migration freigegeben hat.
-- Liegt nur im Repo, damit sie mit dem Pull Request mitkommt.
--
-- Vor dem Merge einmal im SQL-Editor ausführen. Ohne diesen Lauf lehnt
-- public.grosskunden_anfragen jede neue Zeile ab: das Formular schickt
-- keine Branche mehr, und eine leere USt-IdNr. wird als null gespeichert.
--
-- Stand der Produktion aus 20261209_grosskunden.sql:
--   ust_idnr text not null
--   ust_land text not null
--   branche  text not null check (branche in
--            ('Lackierer', 'Werkstatt', 'Händler', 'Sonstiges'))
-- ust_land hängt an der USt-IdNr. Ohne Länderpräfix gibt es keinen Wert,
-- deshalb fällt auch dort NOT NULL weg. Die Spalte branche bleibt, alte
-- Zeilen behalten ihren Wert, neue Zeilen lassen sie leer.
-- ===========================================================================

alter table public.grosskunden_anfragen
  alter column ust_idnr drop not null,
  alter column ust_land drop not null,
  alter column branche drop not null;

-- Inline-Check aus der Anlage heißt in Postgres
-- grosskunden_anfragen_branche_check. Zusätzlich jeden Check lösen,
-- dessen Definition die Spalte branche nennt, falls der Name abweicht.
alter table public.grosskunden_anfragen
  drop constraint if exists grosskunden_anfragen_branche_check;

do $$
declare
  constraint_name name;
begin
  for constraint_name in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'grosskunden_anfragen'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%branche%'
  loop
    execute format('alter table public.grosskunden_anfragen drop constraint %I', constraint_name);
  end loop;
end $$;
