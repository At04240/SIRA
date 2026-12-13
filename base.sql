create table places (
  id uuid primary key,
  name text not null check (char_length(name) between 2 and 80),
  type text not null check (char_length(type) < 40),
  note text check (char_length(note) <= 200),
  lat double precision not null check (lat between 10 and 25.1),
  lng double precision not null check (lng between -12.3 and 4.3),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
alter table places enable row level security;
create policy "proposer" on places for insert to anon, authenticated with check (status = 'pending');
create policy "voir les lieux valides" on places for select to anon, authenticated using (status = 'approved');
-- Remplacez UID_ADMIN par votre identifiant (Authentication > Users)
create policy "admin" on places for all to authenticated
  using (auth.uid() = 'UID_ADMIN') with check (auth.uid() = 'UID_ADMIN');
