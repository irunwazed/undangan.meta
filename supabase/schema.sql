-- ============================================================================
--  Skema buku tamu & RSVP — jalankan seluruh isi file ini di
--  Supabase Dashboard → SQL Editor. Aman dijalankan ulang.
--
--  Tamu (anon key) tidak bisa membaca/menulis tabel secara langsung.
--  Semua akses lewat fungsi di bawah. Anda mengelola data lewat Table Editor.
-- ============================================================================

create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  parent_id  uuid references public.messages (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40),
  body       text not null check (char_length(body) between 1 and 500),
  hidden     boolean not null default false,  -- centang untuk menyembunyikan pesan
  created_at timestamptz not null default now()
);

-- konfirmasi kehadiran yang dikirim bersama pesan
alter table public.messages add column if not exists attendance text check (attendance in ('hadir', 'ragu', 'tidak'));
alter table public.messages add column if not exists pax int not null default 0 check (pax between 0 and 10);

create index if not exists messages_parent_created_idx on public.messages (parent_id, created_at desc);

create table if not exists public.reactions (
  message_id uuid not null references public.messages (id) on delete cascade,
  client_id  uuid not null,
  kind       text not null check (kind in ('love', 'pray', 'laugh', 'wow', 'clap')),
  primary key (message_id, client_id, kind)
);

create table if not exists public.rsvps (
  client_id  uuid primary key,  -- satu perangkat = satu jawaban
  name       text not null check (char_length(name) between 1 and 60),
  status     text not null check (status in ('hadir', 'ragu', 'tidak')),
  pax        int  not null check (pax between 0 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.messages  enable row level security;
alter table public.reactions enable row level security;
alter table public.rsvps     enable row level security;

revoke all on public.messages, public.reactions, public.rsvps from anon, authenticated;

-- Satu pesan beserta jumlah reaksi dan reaksi milik perangkat peminta
create or replace function public.message_json(m public.messages, p_client uuid)
returns jsonb
language sql stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', m.id,
    'name', m.name,
    'body', m.body,
    'attendance', m.attendance,
    'pax', m.pax,
    'created_at', m.created_at,
    'reactions', coalesce((
      select jsonb_object_agg(t.kind, t.n)
      from (select r.kind, count(*) as n from public.reactions r where r.message_id = m.id group by r.kind) t
    ), '{}'::jsonb),
    'mine', coalesce((
      select jsonb_agg(r.kind) from public.reactions r where r.message_id = m.id and r.client_id = p_client
    ), '[]'::jsonb)
  );
$$;

create or replace function public.get_guestbook(p_client uuid, p_limit int default 15)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'total', (
      select count(*)
      from public.messages m
      left join public.messages p on p.id = m.parent_id
      where not m.hidden and not coalesce(p.hidden, false)
    ),
    'thread_count', (select count(*) from public.messages m where m.parent_id is null and not m.hidden),
    'threads', coalesce((
      select jsonb_agg(
        public.message_json(t, p_client) || jsonb_build_object(
          'replies', coalesce((
            select jsonb_agg(public.message_json(c, p_client) order by c.created_at, c.id)
            from public.messages c
            where c.parent_id = t.id and not c.hidden
          ), '[]'::jsonb)
        )
        order by t.created_at desc, t.id
      )
      from (
        select * from public.messages m
        where m.parent_id is null and not m.hidden
        order by m.created_at desc, m.id
        limit least(greatest(coalesce(p_limit, 15), 1), 500)
      ) t
    ), '[]'::jsonb)
  );
$$;

-- versi lama (3 argumen) dibuang agar panggilan tidak ambigu
drop function if exists public.post_message(text, text, uuid);

create or replace function public.post_message(
  p_name text,
  p_body text,
  p_parent uuid default null,
  p_client uuid default null,
  p_status text default null,
  p_pax int default 1
)
returns uuid
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''), E' \t\r\n');
  v_body text := btrim(coalesce(p_body, ''), E' \t\r\n');
  v_all  text;
  v_id   uuid;
  v_status text := case when p_parent is null then p_status end;  -- balasan tanpa konfirmasi
  v_pax  int  := 0;
begin
  if char_length(v_name) not between 1 and 40 then
    raise exception 'Nama harus 1–40 karakter.';
  end if;
  if char_length(v_body) not between 1 and 500 then
    raise exception 'Pesan harus 1–500 karakter.';
  end if;

  v_all := v_name || ' ' || v_body;
  if v_all ~* '(https?://|www\.|\ywa\.me\y|\yt\.me\y|\ybit\.ly\y|\y[a-z0-9-]{2,}\.(com|net|org|id|co|io|me|xyz|site|online|link|info)\y)' then
    raise exception 'Pesan tidak boleh berisi tautan.';
  end if;
  if v_all ~ '(\+?62[[:space:].-]?|0)8([[:space:].-]?[0-9]){7,11}(?![0-9])' then
    raise exception 'Sebaiknya jangan menulis nomor telepon di buku tamu.';
  end if;

  if p_parent is not null and not exists (
    select 1 from public.messages m where m.id = p_parent and m.parent_id is null and not m.hidden
  ) then
    raise exception 'Pesan yang dibalas sudah tidak tersedia.';
  end if;

  if v_status is not null and v_status not in ('hadir', 'ragu', 'tidak') then
    raise exception 'Pilihan kehadiran tidak dikenal.';
  end if;
  if v_status = 'hadir' then
    v_pax := least(greatest(coalesce(p_pax, 1), 1), 10);
  end if;

  insert into public.messages (parent_id, name, body, attendance, pax)
  values (p_parent, v_name, v_body, v_status, v_pax)
  returning id into v_id;

  -- rekap kehadiran: satu perangkat = satu jawaban terbaru
  if v_status is not null and p_client is not null then
    insert into public.rsvps (client_id, name, status, pax)
    values (p_client, v_name, v_status, v_pax)
    on conflict (client_id) do update
      set name = excluded.name, status = excluded.status, pax = excluded.pax, updated_at = now();
  end if;
  return v_id;
end;
$$;

create or replace function public.toggle_reaction(p_client uuid, p_message uuid, p_kind text)
returns void
language plpgsql volatile security definer
set search_path = ''
as $$
begin
  delete from public.reactions r
  where r.message_id = p_message and r.client_id = p_client and r.kind = p_kind;
  if found then
    return;
  end if;

  insert into public.reactions (message_id, client_id, kind)
  select m.id, p_client, p_kind from public.messages m where m.id = p_message and not m.hidden
  on conflict do nothing;
end;
$$;

create or replace function public.submit_rsvp(p_client uuid, p_name text, p_status text, p_pax int)
returns void
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''), E' \t\r\n');
begin
  if char_length(v_name) not between 1 and 60 then
    raise exception 'Nama harus 1–60 karakter.';
  end if;

  insert into public.rsvps (client_id, name, status, pax)
  values (
    p_client,
    v_name,
    p_status,
    case when p_status = 'hadir' then least(greatest(coalesce(p_pax, 1), 1), 10) else 0 end
  )
  on conflict (client_id) do update
    set name = excluded.name, status = excluded.status, pax = excluded.pax, updated_at = now();
end;
$$;

revoke execute on function
  public.message_json(public.messages, uuid),
  public.get_guestbook(uuid, int),
  public.post_message(text, text, uuid, uuid, text, int),
  public.toggle_reaction(uuid, uuid, text),
  public.submit_rsvp(uuid, text, text, int)
from public, anon, authenticated;

grant execute on function
  public.get_guestbook(uuid, int),
  public.post_message(text, text, uuid, uuid, text, int),
  public.toggle_reaction(uuid, uuid, text),
  public.submit_rsvp(uuid, text, text, int)
to anon, authenticated;

-- Muat ulang cache API agar fungsi langsung dikenali
notify pgrst, 'reload schema';
