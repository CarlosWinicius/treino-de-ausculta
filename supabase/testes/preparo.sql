-- Imita o mínimo do Supabase em um Postgres comum, só para testar.
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create role porteiro login noinherit password 'teste'; grant anon, authenticated, service_role to porteiro;
create schema auth; grant usage on schema auth, public to anon, authenticated, service_role;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
grant execute on function auth.uid() to public;
-- O Supabase dá estas permissões por padrão: a migração precisa retirá-las.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
