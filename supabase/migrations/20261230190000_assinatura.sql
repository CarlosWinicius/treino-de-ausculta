-- Lista de espera, conta, assinatura e conteúdo pago do Ausculta.
-- Regra geral: ninguém lê nem grava tabela pelo site, salvo o que uma política abaixo permite.

create table public.lista_espera (
  chave uuid primary key,
  email text not null unique check (email = lower(btrim(email)) and length(email) between 5 and 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  perfil text not null check (perfil in ('Medicina', 'Enfermagem', 'Fisioterapia', 'Outro')),
  consentiu_em timestamptz not null default now()
);

create table public.assinaturas (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  email text not null check (email = lower(btrim(email))),
  origem text not null check (origem in ('hotmart', 'cortesia')),
  fundador boolean not null default false,
  cancelada_em timestamptz,
  criada_em timestamptz not null default now()
);
create index on public.assinaturas (email);

-- O acesso vem dos pagamentos: vale o maior prazo entre os que não foram devolvidos.
create table public.pagamentos (
  transacao text primary key,
  assinatura uuid not null references public.assinaturas (id) on delete cascade,
  situacao text not null check (situacao in ('pago', 'devolvido', 'contestado')),
  centavos integer,
  aprovado_em timestamptz,
  vale_ate timestamptz
);
create index on public.pagamentos (assinatura);

create table public.avisos_hotmart (
  id text primary key,
  evento text not null,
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
alter table public.avisos_hotmart enable row level security;
alter table public.conteudo enable row level security;
alter table public.progresso enable row level security;
revoke all on public.lista_espera, public.assinaturas, public.pagamentos, public.avisos_hotmart, public.conteudo, public.progresso from anon, authenticated;
grant select on public.conteudo to authenticated;
grant select, insert, update, delete on public.progresso to authenticated;
grant all on public.lista_espera, public.assinaturas, public.pagamentos, public.avisos_hotmart, public.conteudo, public.progresso to service_role;

/* ---------- quem tem acesso ---------- */
-- O e-mail só vale depois de confirmado, senão bastaria digitar o de outra pessoa.
create function public.minha_assinatura()
returns table (ate timestamptz, renova boolean, fundador boolean, origem text)
language sql stable security definer set search_path = '' as $$
  select max(p.vale_ate), a.cancelada_em is null and a.origem = 'hotmart', a.fundador, a.origem
  from auth.users u
  join public.assinaturas a on a.email = lower(u.email)
  join public.pagamentos p on p.assinatura = a.id and p.situacao = 'pago'
  where u.id = auth.uid() and u.email_confirmed_at is not null
  group by a.id
  having max(p.vale_ate) > now()
  order by 1 desc limit 1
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
  where a.fundador and exists (select 1 from public.pagamentos p where p.assinatura = a.id and p.situacao = 'pago')
$$;

-- Recebe um aviso da Hotmart já conferido e sem dados pessoais além do e-mail.
-- Pode chegar repetido ou fora de ordem: uma devolução nunca é desfeita por um aviso atrasado.
create function public.aplica_aviso_hotmart(a jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_evento text := a ->> 'evento';
  v_codigo text := coalesce(a ->> 'assinante', a ->> 'transacao');
  v_email text := lower(btrim(a ->> 'email'));
  v_quando timestamptz := (a ->> 'aprovado_em')::timestamptz;
  v_situacao text;
  v_assinatura uuid;
  v_resultado text := 'ignorado';
begin
  perform pg_advisory_xact_lock(hashtext('ausculta-hotmart'));
  if exists (select 1 from public.avisos_hotmart where id = a ->> 'id') then return 'repetido'; end if;

  v_situacao := case v_evento
    when 'PURCHASE_APPROVED' then 'pago' when 'PURCHASE_COMPLETE' then 'pago'
    when 'PURCHASE_REFUNDED' then 'devolvido' when 'PURCHASE_CHARGEBACK' then 'contestado' end;

  if v_situacao is not null then
    if v_codigo is null or v_email is null or a ->> 'transacao' is null then raise exception 'aviso incompleto'; end if;
    if v_situacao = 'pago' and v_quando is null then raise exception 'pagamento sem data'; end if;
    insert into public.assinaturas (codigo, email, origem, fundador)
      values (v_codigo, v_email, 'hotmart', v_situacao = 'pago' and public.vagas_fundador() > 0)
      on conflict (codigo) do nothing;
    select id into v_assinatura from public.assinaturas where codigo = v_codigo;
    insert into public.pagamentos (transacao, assinatura, situacao, centavos, aprovado_em, vale_ate)
      values (a ->> 'transacao', v_assinatura, v_situacao, (a ->> 'centavos')::integer, v_quando,
        -- Três dias de folga para a renovação ser processada.
        coalesce((a ->> 'proxima_cobranca')::timestamptz, v_quando + interval '1 year') + interval '3 days')
      on conflict (transacao) do update set situacao = excluded.situacao
        where public.pagamentos.situacao = 'pago' and excluded.situacao <> 'pago';
    if v_situacao = 'pago' then
      update public.assinaturas set cancelada_em = null where id = v_assinatura and cancelada_em < v_quando;
    end if;
    v_resultado := v_situacao;
  elsif v_evento = 'SUBSCRIPTION_CANCELLATION' then
    -- Cancelar interrompe a renovação. O período já pago continua valendo.
    update public.assinaturas set cancelada_em = coalesce((a ->> 'cancelado_em')::timestamptz, now()) where codigo = v_codigo;
    if not found then raise exception 'assinatura ainda não registrada'; end if;
    v_resultado := 'cancelado';
  end if;

  insert into public.avisos_hotmart (id, evento, resultado) values (a ->> 'id', v_evento, v_resultado);
  return v_resultado;
end $$;

-- Acesso de cortesia, para testes e grupos de ligas.
create function public.da_cortesia(p_email text, p_meses integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_codigo text := 'cortesia:' || gen_random_uuid();
begin
  if p_meses not between 1 and 24 then raise exception 'meses fora do limite'; end if;
  insert into public.assinaturas (codigo, email, origem) values (v_codigo, lower(btrim(p_email)), 'cortesia') returning id into v_id;
  insert into public.pagamentos (transacao, assinatura, situacao, centavos, aprovado_em, vale_ate)
    values (v_codigo, v_id, 'pago', 0, now(), now() + make_interval(months => p_meses));
end $$;

revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function public.entrar_na_lista(text, text, uuid), public.sair_da_lista(uuid), public.vagas_fundador() to anon, authenticated;
grant execute on function public.minha_assinatura(), public.tem_acesso(), public.apagar_minha_conta() to authenticated;
grant execute on function public.aplica_aviso_hotmart(jsonb), public.da_cortesia(text, integer) to service_role;
