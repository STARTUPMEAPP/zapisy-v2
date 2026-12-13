-- Dane przykładowe TYLKO dla lokalnej bazy (npx supabase start / db reset).
-- Nie trafiają do bazy w chmurze przy "db push".
--
-- Konto organizatora do testów lokalnych:
--   e-mail: organizator@example.com, hasło: haslo-testowe

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-1111-1111-111111111111',
  'authenticated', 'authenticated',
  'organizator@example.com',
  extensions.crypt('haslo-testowe', extensions.gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}', '{}',
  '', '', '', ''
);

insert into auth.identities (
  id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
) values (
  gen_random_uuid(),
  '11111111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  'email',
  '{"sub":"11111111-1111-1111-1111-111111111111","email":"organizator@example.com","email_verified":true}',
  now(), now(), now()
);

insert into public.events (tytul, opis, miejsce, data, limit_miejsc, organizer_id)
values (
  'Warsztaty z vibecodingu',
  'Praktyczne warsztaty, na których zbudujesz prostą aplikację z pomocą sztucznej inteligencji. Nie musisz umieć programować – wystarczy ciekawość i własny laptop.',
  'Biblioteka Miejska',
  '2027-03-14 18:00:00+01',
  20,
  '11111111-1111-1111-1111-111111111111'
);
