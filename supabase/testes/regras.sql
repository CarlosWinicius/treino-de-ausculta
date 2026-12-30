-- Cada bloco para com erro se uma regra falhar.
\set ON_ERROR_STOP on
create schema t; grant usage on schema t to public;
create function t.eh(certo boolean, nome text) returns void language plpgsql as $$ begin if certo is not true then raise exception 'FALHOU: %', nome; end if; raise notice 'ok: %', nome; end $$;
create function t.como(papel text, quem uuid default null) returns void language plpgsql as $$ begin perform set_config('request.jwt.claims', json_build_object('sub', quem)::text, false); execute format('set role %I', papel); end $$;
create function t.nega(sql text, nome text) returns void language plpgsql as $$ begin begin execute sql; exception when insufficient_privilege then raise notice 'ok: %', nome; return; end; raise exception 'FALHOU: %', nome; end $$;
create function t.aviso(id text, evento text, trans text, assin text, mail text, aprov timestamptz, prox timestamptz default null) returns text language sql as
$$ select public.aplica_aviso_hotmart(jsonb_build_object('id', id, 'evento', evento, 'transacao', trans, 'assinante', assin, 'email', mail, 'centavos', 4900, 'aprovado_em', aprov, 'proxima_cobranca', prox)) $$;

insert into auth.users values ('00000000-0000-0000-0000-00000000000a', 'Ana@exemplo.com', now()), ('00000000-0000-0000-0000-00000000000b', 'bia@exemplo.com', now()), ('00000000-0000-0000-0000-00000000000c', 'ana2@exemplo.com', null);
insert into public.conteudo values ('fa', 'achado', '{}') on conflict do nothing;

-- visitante
select t.como('anon');
select t.nega('select * from public.' || x, 'visitante não lê ' || x) from unnest(array['lista_espera','assinaturas','pagamentos','avisos_hotmart','conteudo','progresso']) x;
select t.nega($$insert into public.lista_espera values (gen_random_uuid(), 'x@x.com', 'Outro')$$, 'visitante não grava direto na lista');
select t.nega($$select public.aplica_aviso_hotmart('{}')$$, 'visitante não aplica pagamento');
select t.nega($$select public.da_cortesia('x@x.com', 12)$$, 'visitante não dá cortesia');
select t.nega($$select public.apagar_minha_conta()$$, 'visitante não apaga conta');
select public.entrar_na_lista(' Leo@Exemplo.com ', 'Medicina', '11111111-1111-1111-1111-111111111111');
select public.entrar_na_lista('leo@exemplo.com', 'Outro', '22222222-2222-2222-2222-222222222222');
reset role;
select t.eh((select count(*) = 1 and min(perfil) = 'Medicina' from public.lista_espera), 'e-mail repetido não duplica nem muda a lista');
select t.como('anon'); select public.sair_da_lista('22222222-2222-2222-2222-222222222222'); reset role;
select t.eh((select count(*) = 1 from public.lista_espera), 'chave de outra pessoa não tira ninguém da lista');
select t.como('anon'); select public.sair_da_lista('11111111-1111-1111-1111-111111111111'); reset role;
select t.eh((select count(*) = 0 from public.lista_espera), 'sair da lista apaga o e-mail');

-- conta sem assinatura
select t.como('authenticated', '00000000-0000-0000-0000-00000000000a');
select t.eh((select count(*) = 0 from public.conteudo), 'sem assinatura não há conteúdo pago');
select t.nega($$insert into public.progresso (dados) values ('{}')$$, 'sem assinatura não guarda progresso');
select t.nega($$insert into public.assinaturas (codigo, email, origem) values ('x', 'ana@exemplo.com', 'cortesia')$$, 'conta não cria assinatura');
select t.nega($$select public.da_cortesia('ana@exemplo.com', 12)$$, 'conta não dá cortesia');
reset role;

-- compra
select t.eh(t.aviso('e1', 'PURCHASE_APPROVED', 'T1', 'S1', 'ANA@exemplo.com', now(), now() + interval '1 year') = 'pago', 'compra aprovada');
select t.eh(t.aviso('e1', 'PURCHASE_APPROVED', 'T1', 'S1', 'ana@exemplo.com', now()) = 'repetido', 'aviso repetido não conta duas vezes');
select t.eh(public.vagas_fundador() = 99, 'uma vaga de fundador usada');
select t.como('authenticated', '00000000-0000-0000-0000-00000000000a');
select t.eh((select count(*) > 0 from public.conteudo), 'assinante lê o conteúdo');
select t.eh((select renova and fundador and ate > now() + interval '1 year' from public.minha_assinatura()), 'assinatura ativa, fundadora e com folga');
insert into public.progresso (dados) values ('{"a":1}');
select t.nega($$insert into public.conteudo values ('x', 'achado', '{}')$$, 'assinante não altera o conteúdo');
select t.nega($$insert into public.progresso values ('00000000-0000-0000-0000-00000000000b', '{}')$$, 'assinante não grava no progresso de outro');
reset role;
select t.como('authenticated', '00000000-0000-0000-0000-00000000000b');
select t.eh((select count(*) = 0 from public.conteudo) and (select count(*) = 0 from public.progresso), 'outra conta não vê conteúdo nem progresso alheio');
reset role;

-- cancelamento e reembolso
select t.eh(t.aviso('e2', 'SUBSCRIPTION_CANCELLATION', null, 'S1', 'ana@exemplo.com', null) = 'cancelado', 'cancelamento');
select t.como('authenticated', '00000000-0000-0000-0000-00000000000a');
select t.eh((select not renova from public.minha_assinatura()), 'quem cancela usa até o fim do período');
reset role;
select t.eh(t.aviso('e3', 'PURCHASE_REFUNDED', 'T1', 'S1', 'ana@exemplo.com', now()) = 'devolvido', 'reembolso');
select t.aviso('e4', 'PURCHASE_COMPLETE', 'T1', 'S1', 'ana@exemplo.com', now());
select t.eh(public.vagas_fundador() = 100, 'reembolso devolve a vaga');
select t.como('authenticated', '00000000-0000-0000-0000-00000000000a');
select t.eh((select count(*) = 0 from public.conteudo), 'reembolso corta o acesso, mesmo com aviso atrasado depois');
reset role;
select t.aviso('e5', 'PURCHASE_CHARGEBACK', 'T2', 'S2', 'bia@exemplo.com', now()), t.aviso('e6', 'PURCHASE_APPROVED', 'T2', 'S2', 'bia@exemplo.com', now());
select t.como('authenticated', '00000000-0000-0000-0000-00000000000b');
select t.eh(not public.tem_acesso(), 'contestação que chega antes da aprovação também bloqueia');
reset role;

-- renovação, vencimento, cortesia, e-mail não confirmado
select t.aviso('e7', 'PURCHASE_APPROVED', 'T3', 'S3', 'bia@exemplo.com', now() - interval '2 years', now() - interval '1 year');
select t.como('authenticated', '00000000-0000-0000-0000-00000000000b'); select t.eh(not public.tem_acesso(), 'período vencido não dá acesso'); reset role;
select t.aviso('e8', 'PURCHASE_APPROVED', 'T4', 'S3', 'bia@exemplo.com', now());
select t.como('authenticated', '00000000-0000-0000-0000-00000000000b'); select t.eh(public.tem_acesso(), 'renovação volta a liberar'); reset role;
select t.eh(t.aviso('e9', 'PURCHASE_DELAYED', 'T5', 'S3', 'bia@exemplo.com', null) = 'ignorado', 'evento sem efeito só fica registrado');
select public.da_cortesia('ana2@exemplo.com', 1);
select t.como('authenticated', '00000000-0000-0000-0000-00000000000c'); select t.eh(not public.tem_acesso(), 'e-mail não confirmado não recebe acesso'); reset role;
update auth.users set email_confirmed_at = now() where email = 'ana2@exemplo.com';
select t.como('authenticated', '00000000-0000-0000-0000-00000000000c'); select t.eh((select origem = 'cortesia' and not renova from public.minha_assinatura()), 'cortesia libera sem renovação'); reset role;

-- limite de fundadores
select count(t.aviso('f' || i, 'PURCHASE_APPROVED', 'F' || i, 'FS' || i, 'f' || i || '@exemplo.com', now())) from generate_series(1, 105) i;
select t.eh(public.vagas_fundador() = 0 and (select count(*) = 101 from public.assinaturas where fundador), 'só 100 fundadores com pagamento válido');

-- apagar conta
select t.como('authenticated', '00000000-0000-0000-0000-00000000000a'); select public.apagar_minha_conta(); reset role;
select t.eh(not exists (select 1 from auth.users where email = 'Ana@exemplo.com') and not exists (select 1 from public.progresso), 'apagar a conta leva o login e o progresso');
