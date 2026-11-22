-- Chuchi: Datenbank für Haushalt-Synchronisierung (Supabase / Postgres).
-- Im Supabase-Dashboard unter «SQL Editor» komplett einfügen und ausführen.
-- Das Skript ist wiederholbar: mehrmals ausführen schadet nicht.
--
-- Grundsätze
-- * Jede Person hat ein eigenes Konto (auth.users). Ein Haushalt hat höchstens 6 Mitglieder,
--   jede Person gehört höchstens einem Haushalt an.
-- * Row Level Security (RLS): Man sieht nur Daten des eigenen Haushalts bzw. die eigenen.
-- * Gründen, Beitreten, Verlassen nur über die Funktionen unten (security definer).
-- * Daten werden im Betrieb nie hart gelöscht, sondern als «geloescht» markiert (Grabstein). Grund:
--   Realtime verschickt DELETE-Ereignisse ohne RLS-Prüfung an alle Abonnenten einer Tabelle.
--   Einzige Ausnahme: Geht das letzte Mitglied, wird der ganze Haushalt gelöscht (siehe haushalt_verlassen).

-- ---------------------------------------------------------------- Tabellen

create table if not exists public.haushalte (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-HJKMNP-Z2-9]{6}$'),
  erstellt_von uuid references auth.users (id) on delete set null,
  erstellt timestamptz not null default now(),
  geaendert timestamptz not null default now()
);

create table if not exists public.haushalt_mitglieder (
  haushalt_id uuid not null references public.haushalte (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  anzeigename text not null default '' check (char_length(anzeigename) <= 40),
  beigetreten timestamptz not null default now(),
  primary key (haushalt_id, user_id),
  unique (user_id)
);

-- Geteilte Daten: ein Eintrag pro Teil und Schlüssel (z. B. teil «einkauf», schluessel = Posten-ID).
create table if not exists public.geteilte_eintraege (
  haushalt_id uuid not null references public.haushalte (id) on delete cascade,
  teil text not null check (teil in ('vorrat', 'grundvorrat', 'plan', 'einkauf', 'rezepte', 'notizen', 'fotos')),
  schluessel text not null check (char_length(schluessel) between 1 and 200),
  wert jsonb,
  geloescht boolean not null default false,
  zeit bigint not null, -- Zeitstempel des Geräts in ms (letzter Schreiber gewinnt pro Eintrag)
  geraet text not null default '' check (char_length(geraet) <= 64),
  autor uuid default auth.uid(),
  aktualisiert timestamptz not null default now(),
  primary key (haushalt_id, teil, schluessel),
  check (wert is null or pg_column_size(wert) <= 200000)
);
create index if not exists geteilte_eintraege_aktualisiert on public.geteilte_eintraege (haushalt_id, aktualisiert);

-- Persönliche Daten (Favoriten, zuletzt angesehen, Portionen, Darstellung): nur für die Person selbst.
create table if not exists public.persoenliche_eintraege (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  teil text not null check (teil in ('favoriten', 'zuletzt', 'portionen', 'thema')),
  schluessel text not null check (char_length(schluessel) between 1 and 200),
  wert jsonb,
  geloescht boolean not null default false,
  zeit bigint not null,
  geraet text not null default '' check (char_length(geraet) <= 64),
  aktualisiert timestamptz not null default now(),
  primary key (user_id, teil, schluessel),
  check (wert is null or pg_column_size(wert) <= 50000)
);
create index if not exists persoenliche_eintraege_aktualisiert on public.persoenliche_eintraege (user_id, aktualisiert);

-- Swipes: gefällt / gefällt nicht pro Person und Rezept.
create table if not exists public.swipes (
  haushalt_id uuid not null references public.haushalte (id) on delete cascade,
  user_id uuid not null default auth.uid(),
  rezept_id text not null check (char_length(rezept_id) between 1 and 200),
  gefaellt boolean not null,
  geloescht boolean not null default false,
  zeit bigint not null,
  aktualisiert timestamptz not null default now(),
  primary key (haushalt_id, user_id, rezept_id)
);
create index if not exists swipes_aktualisiert on public.swipes (haushalt_id, aktualisiert);

-- Fehlversuche beim Beitreten (gegen Durchprobieren von Codes). Nur intern genutzt.
create table if not exists public.beitritt_versuche (
  user_id uuid not null,
  zeit timestamptz not null default now()
);
create index if not exists beitritt_versuche_user on public.beitritt_versuche (user_id, zeit);

-- ---------------------------------------------------------------- Hilfsfunktionen

-- Ist die angemeldete Person Mitglied dieses Haushalts? (security definer: umgeht RLS, keine Rekursion)
create or replace function public.ist_mitglied(p_haushalt uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.haushalt_mitglieder
    where haushalt_id = p_haushalt and user_id = auth.uid()
  );
$$;

-- Darf die Person auf diesen Storage-Pfad zugreifen? Pfad: «<haushalt-id>/<datei>»
create or replace function public.foto_pfad_erlaubt(p_name text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select case
    when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then public.ist_mitglied(split_part(p_name, '/', 1)::uuid)
    else false
  end;
$$;

-- Bei jedem Beitritt/Austritt/Namenswechsel den Haushalt «anstupsen» (Realtime-UPDATE an die Mitglieder).
create or replace function public.haushalt_anstupsen()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.haushalte set geaendert = now() where id = coalesce(new.haushalt_id, old.haushalt_id);
  return null;
end;
$$;

drop trigger if exists mitglieder_anstupsen on public.haushalt_mitglieder;
create trigger mitglieder_anstupsen after insert or update or delete on public.haushalt_mitglieder
  for each row execute function public.haushalt_anstupsen();

-- Zufälliger Code aus 6 Zeichen ohne verwechselbare Zeichen (kein 0/O, 1/I/L).
create or replace function public.neuer_code()
returns text language plpgsql volatile set search_path = public, pg_temp as $$
declare
  zeichen constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  -- gen_random_uuid() ist in Postgres eingebaut (kryptografischer Zufall); die ersten 6 Bytes sind voll zufällig.
  bytes bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
  ergebnis text := '';
begin
  for i in 0..5 loop
    ergebnis := ergebnis || substr(zeichen, 1 + (get_byte(bytes, i) % length(zeichen)), 1);
  end loop;
  return ergebnis;
end;
$$;

-- ---------------------------------------------------------------- Haushalt-Funktionen (RPC)

create or replace function public.haushalt_erstellen(p_anzeigename text default '')
returns jsonb language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  ich uuid := auth.uid();
  neu public.haushalte;
begin
  if ich is null then raise exception 'nicht angemeldet'; end if;
  if exists (select 1 from public.haushalt_mitglieder where user_id = ich) then
    raise exception 'schon_mitglied';
  end if;
  loop
    begin
      insert into public.haushalte (code, erstellt_von) values (public.neuer_code(), ich) returning * into neu;
      exit;
    exception when unique_violation then
      -- Code existiert schon: neuen ziehen
    end;
  end loop;
  insert into public.haushalt_mitglieder (haushalt_id, user_id, anzeigename)
    values (neu.id, ich, left(coalesce(trim(p_anzeigename), ''), 40));
  return jsonb_build_object('id', neu.id, 'code', neu.code);
end;
$$;

-- Gibt {ok, id} oder {ok:false, fehler} zurück (kein raise, damit Fehlversuche gezählt bleiben).
create or replace function public.haushalt_beitreten(p_code text, p_anzeigename text default '')
returns jsonb language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  ich uuid := auth.uid();
  code_n text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  ziel uuid;
begin
  if ich is null then raise exception 'nicht angemeldet'; end if;
  if exists (select 1 from public.haushalt_mitglieder where user_id = ich) then
    return jsonb_build_object('ok', false, 'fehler', 'schon_mitglied');
  end if;
  delete from public.beitritt_versuche where zeit < now() - interval '1 day';
  if (select count(*) from public.beitritt_versuche where user_id = ich and zeit > now() - interval '1 hour') >= 10 then
    return jsonb_build_object('ok', false, 'fehler', 'zu_viele_versuche');
  end if;
  select id into ziel from public.haushalte where code = code_n;
  if ziel is null then
    insert into public.beitritt_versuche (user_id) values (ich);
    return jsonb_build_object('ok', false, 'fehler', 'code_unbekannt');
  end if;
  -- Sperre gegen gleichzeitige Beitritte über die Obergrenze hinaus
  perform 1 from public.haushalte where id = ziel for update;
  if not found then -- eben gelöscht (letztes Mitglied ist gegangen)
    return jsonb_build_object('ok', false, 'fehler', 'code_unbekannt');
  end if;
  if (select count(*) from public.haushalt_mitglieder where haushalt_id = ziel) >= 6 then
    return jsonb_build_object('ok', false, 'fehler', 'voll');
  end if;
  insert into public.haushalt_mitglieder (haushalt_id, user_id, anzeigename)
    values (ziel, ich, left(coalesce(trim(p_anzeigename), ''), 40));
  return jsonb_build_object('ok', true, 'id', ziel);
end;
$$;

-- Verlassen: Mitgliedschaft löschen. Bleibt jemand zurück, bleiben die Daten für diese Person.
-- Geht das letzte Mitglied, wird der Haushalt mit allen Daten gelöscht (der Code ist danach wertlos).
--
-- Realtime verschickt DELETE-Ereignisse ohne RLS-Prüfung (nur mit Primärschlüssel) an alle Abonnenten
-- einer Tabelle. Damit darin nichts Inhaltliches steht (Rezept-IDs, Zutaten, Benutzer-IDs), werden die
-- Schlüssel vor dem Löschen durch Zufallswerte ersetzt. Diese UPDATEs prüft Realtime per RLS – und
-- da niemand mehr Mitglied ist, erhält sie niemand. Übrig bleibt nur die ID des gelöschten Haushalts.
-- Fotos in Storage löscht die App vor dem Verlassen; was übrig bleibt, ist ohne Mitglieder für
-- niemanden mehr lesbar (siehe foto_pfad_erlaubt).
create or replace function public.haushalt_verlassen()
returns void language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  ich uuid := auth.uid();
  h uuid;
begin
  if ich is null then raise exception 'nicht angemeldet'; end if;
  select haushalt_id into h from public.haushalt_mitglieder where user_id = ich;
  if h is null then return; end if;
  -- Sperre: gleichzeitiges Verlassen/Beitreten nacheinander abarbeiten
  perform 1 from public.haushalte where id = h for update;
  delete from public.haushalt_mitglieder where user_id = ich;
  if exists (select 1 from public.haushalt_mitglieder where haushalt_id = h) then return; end if;

  update public.geteilte_eintraege set schluessel = gen_random_uuid()::text, wert = null where haushalt_id = h;
  update public.swipes set user_id = gen_random_uuid(), rezept_id = gen_random_uuid()::text where haushalt_id = h;
  delete from public.geteilte_eintraege where haushalt_id = h;
  delete from public.swipes where haushalt_id = h;
  delete from public.haushalte where id = h;
end;
$$;

-- Aufräumen für Haushalte ohne Mitglieder aus älteren Versionen dieses Skripts (gleiches Vorgehen).
do $$
declare
  h uuid;
begin
  for h in select id from public.haushalte x
           where not exists (select 1 from public.haushalt_mitglieder m where m.haushalt_id = x.id) loop
    update public.geteilte_eintraege set schluessel = gen_random_uuid()::text, wert = null where haushalt_id = h;
    update public.swipes set user_id = gen_random_uuid(), rezept_id = gen_random_uuid()::text where haushalt_id = h;
    delete from public.geteilte_eintraege where haushalt_id = h;
    delete from public.swipes where haushalt_id = h;
    delete from public.haushalte where id = h;
  end loop;
end;
$$;

create or replace function public.anzeigename_setzen(p_anzeigename text)
returns void language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  update public.haushalt_mitglieder set anzeigename = left(coalesce(trim(p_anzeigename), ''), 40)
    where user_id = auth.uid();
end;
$$;

-- ---------------------------------------------------------------- Schreib-Funktionen (RPC)
-- security invoker: RLS gilt. Ein Eintrag wird nur überschrieben, wenn der neue jünger ist
-- (gleiche Zeit: höhere Geräte-ID gewinnt) – genau wie im Client (src/daten/mischen.ts).

create or replace function public.eintraege_schreiben(p_haushalt uuid, p_eintraege jsonb)
returns void language sql volatile security invoker set search_path = public, pg_temp as $$
  insert into public.geteilte_eintraege as e (haushalt_id, teil, schluessel, wert, geloescht, zeit, geraet, autor, aktualisiert)
  select p_haushalt, x.teil, x.schluessel, case when coalesce(x.geloescht, false) then null else x.wert end,
         coalesce(x.geloescht, false), x.zeit, coalesce(x.geraet, ''), auth.uid(), now()
  from jsonb_to_recordset(p_eintraege) as x(teil text, schluessel text, wert jsonb, geloescht boolean, zeit bigint, geraet text)
  on conflict (haushalt_id, teil, schluessel) do update
    set wert = excluded.wert, geloescht = excluded.geloescht, zeit = excluded.zeit, geraet = excluded.geraet,
        autor = excluded.autor, aktualisiert = now()
    where excluded.zeit > e.zeit or (excluded.zeit = e.zeit and excluded.geraet > e.geraet);
$$;

create or replace function public.persoenliche_schreiben(p_eintraege jsonb)
returns void language sql volatile security invoker set search_path = public, pg_temp as $$
  insert into public.persoenliche_eintraege as e (user_id, teil, schluessel, wert, geloescht, zeit, geraet, aktualisiert)
  select auth.uid(), x.teil, x.schluessel, case when coalesce(x.geloescht, false) then null else x.wert end,
         coalesce(x.geloescht, false), x.zeit, coalesce(x.geraet, ''), now()
  from jsonb_to_recordset(p_eintraege) as x(teil text, schluessel text, wert jsonb, geloescht boolean, zeit bigint, geraet text)
  on conflict (user_id, teil, schluessel) do update
    set wert = excluded.wert, geloescht = excluded.geloescht, zeit = excluded.zeit, geraet = excluded.geraet, aktualisiert = now()
    where excluded.zeit > e.zeit or (excluded.zeit = e.zeit and excluded.geraet > e.geraet);
$$;

create or replace function public.swipes_schreiben(p_haushalt uuid, p_swipes jsonb)
returns void language sql volatile security invoker set search_path = public, pg_temp as $$
  insert into public.swipes as s (haushalt_id, user_id, rezept_id, gefaellt, geloescht, zeit, aktualisiert)
  select p_haushalt, auth.uid(), x.rezept_id, coalesce(x.gefaellt, false), coalesce(x.geloescht, false), x.zeit, now()
  from jsonb_to_recordset(p_swipes) as x(rezept_id text, gefaellt boolean, geloescht boolean, zeit bigint)
  on conflict (haushalt_id, user_id, rezept_id) do update
    set gefaellt = excluded.gefaellt, geloescht = excluded.geloescht, zeit = excluded.zeit, aktualisiert = now()
    where excluded.zeit > s.zeit;
$$;

-- ---------------------------------------------------------------- Rechte

revoke all on function public.ist_mitglied(uuid) from public, anon;
revoke all on function public.foto_pfad_erlaubt(text) from public, anon;
revoke all on function public.haushalt_anstupsen() from public, anon, authenticated;
revoke all on function public.neuer_code() from public, anon, authenticated;
revoke all on function public.haushalt_erstellen(text) from public, anon;
revoke all on function public.haushalt_beitreten(text, text) from public, anon;
revoke all on function public.haushalt_verlassen() from public, anon;
revoke all on function public.anzeigename_setzen(text) from public, anon;
revoke all on function public.eintraege_schreiben(uuid, jsonb) from public, anon;
revoke all on function public.persoenliche_schreiben(jsonb) from public, anon;
revoke all on function public.swipes_schreiben(uuid, jsonb) from public, anon;

grant execute on function public.ist_mitglied(uuid) to authenticated;
grant execute on function public.foto_pfad_erlaubt(text) to authenticated;
grant execute on function public.haushalt_erstellen(text) to authenticated;
grant execute on function public.haushalt_beitreten(text, text) to authenticated;
grant execute on function public.haushalt_verlassen() to authenticated;
grant execute on function public.anzeigename_setzen(text) to authenticated;
grant execute on function public.eintraege_schreiben(uuid, jsonb) to authenticated;
grant execute on function public.persoenliche_schreiben(jsonb) to authenticated;
grant execute on function public.swipes_schreiben(uuid, jsonb) to authenticated;

-- Tabellen: anon bekommt nichts; authenticated nur, was die Policies erlauben.
revoke all on public.haushalte, public.haushalt_mitglieder, public.geteilte_eintraege,
  public.persoenliche_eintraege, public.swipes, public.beitritt_versuche from anon, authenticated;
grant select on public.haushalte, public.haushalt_mitglieder to authenticated;
grant select, insert, update on public.geteilte_eintraege, public.persoenliche_eintraege, public.swipes to authenticated;

-- ---------------------------------------------------------------- Row Level Security

alter table public.haushalte enable row level security;
alter table public.haushalt_mitglieder enable row level security;
alter table public.geteilte_eintraege enable row level security;
alter table public.persoenliche_eintraege enable row level security;
alter table public.swipes enable row level security;
alter table public.beitritt_versuche enable row level security; -- keine Policies: nur Funktionen

drop policy if exists "haushalt lesen" on public.haushalte;
create policy "haushalt lesen" on public.haushalte for select to authenticated
  using (public.ist_mitglied(id));

drop policy if exists "mitglieder lesen" on public.haushalt_mitglieder;
create policy "mitglieder lesen" on public.haushalt_mitglieder for select to authenticated
  using (user_id = auth.uid() or public.ist_mitglied(haushalt_id));

drop policy if exists "eintraege lesen" on public.geteilte_eintraege;
create policy "eintraege lesen" on public.geteilte_eintraege for select to authenticated
  using (public.ist_mitglied(haushalt_id));
drop policy if exists "eintraege anlegen" on public.geteilte_eintraege;
create policy "eintraege anlegen" on public.geteilte_eintraege for insert to authenticated
  with check (public.ist_mitglied(haushalt_id) and autor = auth.uid());
drop policy if exists "eintraege aendern" on public.geteilte_eintraege;
create policy "eintraege aendern" on public.geteilte_eintraege for update to authenticated
  using (public.ist_mitglied(haushalt_id))
  with check (public.ist_mitglied(haushalt_id) and autor = auth.uid());

drop policy if exists "eigene lesen" on public.persoenliche_eintraege;
create policy "eigene lesen" on public.persoenliche_eintraege for select to authenticated
  using (user_id = auth.uid());
drop policy if exists "eigene anlegen" on public.persoenliche_eintraege;
create policy "eigene anlegen" on public.persoenliche_eintraege for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists "eigene aendern" on public.persoenliche_eintraege;
create policy "eigene aendern" on public.persoenliche_eintraege for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "swipes lesen" on public.swipes;
create policy "swipes lesen" on public.swipes for select to authenticated
  using (public.ist_mitglied(haushalt_id));
drop policy if exists "swipes anlegen" on public.swipes;
create policy "swipes anlegen" on public.swipes for insert to authenticated
  with check (user_id = auth.uid() and public.ist_mitglied(haushalt_id));
drop policy if exists "swipes aendern" on public.swipes;
create policy "swipes aendern" on public.swipes for update to authenticated
  using (user_id = auth.uid() and public.ist_mitglied(haushalt_id))
  with check (user_id = auth.uid() and public.ist_mitglied(haushalt_id));

-- ---------------------------------------------------------------- Storage (eigene Fotos)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "chuchi fotos lesen" on storage.objects;
create policy "chuchi fotos lesen" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and public.foto_pfad_erlaubt(name));
drop policy if exists "chuchi fotos hochladen" on storage.objects;
create policy "chuchi fotos hochladen" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and public.foto_pfad_erlaubt(name));
drop policy if exists "chuchi fotos ersetzen" on storage.objects;
create policy "chuchi fotos ersetzen" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and public.foto_pfad_erlaubt(name))
  with check (bucket_id = 'fotos' and public.foto_pfad_erlaubt(name));
drop policy if exists "chuchi fotos loeschen" on storage.objects;
create policy "chuchi fotos loeschen" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and public.foto_pfad_erlaubt(name));

-- ---------------------------------------------------------------- Realtime
-- Nur Tabellen, in denen im Betrieb nie hart gelöscht wird (siehe oben). haushalt_mitglieder ist bewusst
-- nicht dabei; Beitritte/Austritte kommen als UPDATE von «haushalte» (Trigger oben).

do $$
declare
  t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  foreach t in array array['haushalte', 'geteilte_eintraege', 'persoenliche_eintraege', 'swipes'] loop
    if not exists (
      select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end;
$$;
