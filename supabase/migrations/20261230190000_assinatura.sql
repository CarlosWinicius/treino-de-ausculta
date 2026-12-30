-- Lista de espera, conta, assinatura e conteúdo pago do Ausculta.
-- Regra geral: ninguém lê nem grava tabela pelo site, salvo o que uma política abaixo permite.

create table public.lista_espera (
  chave uuid primary key,
  email text not null unique check (email = lower(btrim(email)) and length(email) between 5 and 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  perfil text not null check (perfil in ('Medicina', 'Enfermagem', 'Fisioterapia', 'Outro')),
  consentiu_em timestamptz not null default now()
);

-- Nasce quando a pessoa abre a página de pagamento, e só dá acesso depois do pagamento.
create table public.assinaturas (
  id uuid primary key default gen_random_uuid(),
  -- Código da página de pagamento e, depois de paga, o da assinatura no serviço de pagamento.
  checkout text not null unique,
  externa text,
  email text not null check (email = lower(btrim(email))),
  origem text not null check (origem in ('pagamento', 'cortesia')),
  fundador boolean not null default false,
  cancelada_em timestamptz,
  -- Reembolso anula o que foi pago até ali.
  devolvida_em timestamptz,
  em_disputa boolean not null default false,
  disputa_em timestamptz,
  criada_em timestamptz not null default now()
);
create index on public.assinaturas (email);

create table public.pagamentos (
  id text primary key,
  assinatura uuid not null references public.assinaturas (id) on delete cascade,
  centavos integer,
  pago_em timestamptz not null,
  vale_ate timestamptz not null
);
create index on public.pagamentos (assinatura);

create table public.avisos_pagamento (
  id text primary key,
  tipo text not null,
  resultado text not null,
  recebido_em timestamptz not null default now()
);

create table public.conteudo (
  id text primary key,
  tipo text not null check (tipo in ('achado', 'caso')),
  dados jsonb not null
);

create table public.progresso (
  usuario uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  dados jsonb not null check (jsonb_typeof(dados) = 'object' and octet_length(dados::text) < 2000000),
  atualizado_em timestamptz not null default now()
);

alter table public.lista_espera enable row level security;
alter table public.assinaturas enable row level security;
alter table public.pagamentos enable row level security;
alter table public.avisos_pagamento enable row level security;
alter table public.conteudo enable row level security;
alter table public.progresso enable row level security;
revoke all on public.lista_espera, public.assinaturas, public.pagamentos, public.avisos_pagamento, public.conteudo, public.progresso from anon, authenticated;
grant select on public.conteudo to authenticated;
grant select, insert, update, delete on public.progresso to authenticated;
grant all on public.lista_espera, public.assinaturas, public.pagamentos, public.avisos_pagamento, public.conteudo, public.progresso to service_role;

/* ---------- quem tem acesso ---------- */
create view public.assinaturas_validas with (security_invoker = true) as
  select a.id, a.email, a.externa, a.origem, a.fundador, max(p.vale_ate) as ate, a.cancelada_em is null and a.origem = 'pagamento' as renova
  from public.assinaturas a
  join public.pagamentos p on p.assinatura = a.id and p.pago_em > coalesce(a.devolvida_em, '-infinity')
  where not a.em_disputa
  group by a.id
  having max(p.vale_ate) > now();
revoke all on public.assinaturas_validas from anon, authenticated;
grant select on public.assinaturas_validas to service_role;

-- O e-mail só vale depois de confirmado, senão bastaria digitar o de outra pessoa.
create function public.minha_assinatura()
returns table (ate timestamptz, renova boolean, fundador boolean, origem text)
language sql stable security definer set search_path = '' as $$
  select v.ate, v.renova, v.fundador, v.origem
  from auth.users u join public.assinaturas_validas v on v.email = lower(u.email)
  where u.id = auth.uid() and u.email_confirmed_at is not null
  order by v.ate desc limit 1
$$;

create function public.tem_acesso() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.minha_assinatura())
$$;

create policy "assinante lê o conteúdo" on public.conteudo for select to authenticated using ((select public.tem_acesso()));
create policy "lê o próprio progresso" on public.progresso for select to authenticated using (usuario = (select auth.uid()));
create policy "cria o próprio progresso" on public.progresso for insert to authenticated with check (usuario = (select auth.uid()) and (select public.tem_acesso()));
create policy "muda o próprio progresso" on public.progresso for update to authenticated using (usuario = (select auth.uid())) with check (usuario = (select auth.uid()) and (select public.tem_acesso()));
create policy "apaga o próprio progresso" on public.progresso for delete to authenticated using (usuario = (select auth.uid()));

create function public.marca_atualizacao() returns trigger language plpgsql set search_path = '' as $$
begin new.atualizado_em := now(); return new; end $$;
create trigger progresso_atualizado before update on public.progresso for each row execute function public.marca_atualizacao();

/* ---------- lista de espera ---------- */
-- Não diz se o e-mail já estava na lista. O limite por hora contém robôs.
create function public.entrar_na_lista(p_email text, p_perfil text, p_chave uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.lista_espera where consentiu_em > now() - interval '1 hour') >= 300 then
    raise exception 'muitos pedidos agora' using errcode = 'P0001';
  end if;
  insert into public.lista_espera (chave, email, perfil) values (p_chave, lower(btrim(p_email)), p_perfil) on conflict do nothing;
end $$;

create function public.sair_da_lista(p_chave uuid) returns void
language sql security definer set search_path = '' as $$ delete from public.lista_espera where chave = p_chave $$;

/* ---------- conta ---------- */
create function public.apagar_minha_conta() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sem login' using errcode = '42501'; end if;
  delete from public.lista_espera where email = (select lower(email) from auth.users where id = auth.uid());
  delete from auth.users where id = auth.uid();
end $$;

/* ---------- pagamentos ---------- */
create function public.vagas_fundador() returns integer
language sql stable security definer set search_path = '' as $$
  select greatest(0, 100 - count(*))::integer from public.assinaturas a
  where a.fundador and exists (select 1 from public.pagamentos p where p.assinatura = a.id and p.pago_em > coalesce(a.devolvida_em, '-infinity'))
$$;

-- Aviso do serviço de pagamento, já conferido e sem dados pessoais.
-- Pode chegar repetido ou fora de ordem, por isso cada fato guarda a hora em que aconteceu.
create function public.aplica_aviso(a jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_tipo text := a ->> 'tipo';
  v_quando timestamptz := (a ->> 'quando')::timestamptz;
  v_id uuid;
begin
  if a ->> 'id' is null or v_tipo is null then raise exception 'aviso incompleto'; end if;
  perform pg_advisory_xact_lock(hashtext('ausculta-pagamento'));
  if exists (select 1 from public.avisos_pagamento where id = a ->> 'id') then return 'repetido'; end if;
  select id into v_id from public.assinaturas where checkout = a ->> 'checkout' or (a ->> 'checkout' is null and externa = a ->> 'externa');

  if v_id is null then v_tipo := 'desconhecido'; -- A mesma conta pode vender outras coisas.
  elsif v_quando is null then raise exception 'aviso sem data';
  elsif v_tipo = 'pago' then
    update public.assinaturas set externa = coalesce(a ->> 'externa', externa) where id = v_id;
    -- Um ano, com três dias de folga para a renovação ser processada.
    insert into public.pagamentos (id, assinatura, centavos, pago_em, vale_ate)
      values (a ->> 'pagamento', v_id, (a ->> 'centavos')::integer, v_quando, v_quando + interval '1 year 3 days')
      on conflict (id) do nothing;
  elsif v_tipo = 'cancelado' then
    -- Cancelar interrompe a renovação. O período já pago continua valendo.
    update public.assinaturas set cancelada_em = v_quando where id = v_id and cancelada_em is null;
  elsif v_tipo = 'devolvido' then
    update public.assinaturas set devolvida_em = greatest(devolvida_em, v_quando), cancelada_em = coalesce(cancelada_em, v_quando) where id = v_id;
  elsif v_tipo in ('disputa', 'disputa_ganha') then
    update public.assinaturas set em_disputa = v_tipo = 'disputa', disputa_em = v_quando where id = v_id and (disputa_em is null or disputa_em < v_quando);
  else v_tipo := 'ignorado';
  end if;

  insert into public.avisos_pagamento (id, tipo, resultado) values (a ->> 'id', a ->> 'tipo', v_tipo);
  return v_tipo;
end $$;

-- Acesso de cortesia, para testes e grupos de ligas.
create function public.da_cortesia(p_email text, p_meses integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_codigo text := 'cortesia:' || gen_random_uuid();
begin
  if p_meses not between 1 and 24 then raise exception 'meses fora do limite'; end if;
  insert into public.assinaturas (checkout, email, origem) values (v_codigo, lower(btrim(p_email)), 'cortesia') returning id into v_id;
  insert into public.pagamentos (id, assinatura, centavos, pago_em, vale_ate)
    values (v_codigo, v_id, 0, now(), now() + make_interval(months => p_meses));
end $$;

revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function public.entrar_na_lista(text, text, uuid), public.sair_da_lista(uuid), public.vagas_fundador() to anon, authenticated;
grant execute on function public.minha_assinatura(), public.tem_acesso(), public.apagar_minha_conta() to authenticated;
grant execute on function public.aplica_aviso(jsonb), public.da_cortesia(text, integer) to service_role;
