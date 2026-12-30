-- Cada bloco para com erro se uma regra falhar.
\set ON_ERROR_STOP on
create schema t; grant usage on schema t to public;
create function t.eh(certo boolean, nome text) returns void language plpgsql as $$ begin if certo is not true then raise exception 'FALHOU: %', nome; end if; raise notice 'ok: %', nome; end $$;
create function t.como(papel text, quem uuid default null) returns void language plpgsql as $$ begin perform set_config('request.jwt.claims', json_build_object('sub', quem)::text, false); execute format('set role %I', papel); end $$;
create function t.nega(sql text, nome text) returns void language plpgsql as $$ begin begin execute sql; exception when insufficient_privilege then raise notice 'ok: %', nome; return; end; raise exception 'FALHOU: %', nome; end $$;
create function t.aviso(id text, tipo text, checkout text, quando timestamptz default now(), pagamento text default null) returns text language sql as
$$ select public.aplica_aviso(jsonb_build_object('id', id, 'tipo', tipo, 'checkout', checkout, 'externa', 'subs_' || checkout, 'pagamento', pagamento, 'centavos', 4900, 'quando', quando)) $$;
create function t.pedido(checkout text, mail text, fund boolean default false) returns void language sql as $$ insert into public.assinaturas (checkout, email, origem, fundador) values (checkout, mail, 'pagamento', fund) $$;

insert into auth.users values ('00000000-0000-0000-0000-00000000000a', 'Ana@exemplo.com', now()), ('00000000-0000-0000-0000-00000000000b', 'bia@exemplo.com', now()), ('00000000-0000-0000-0000-00000000000c', 'ana2@exemplo.com', null);
insert into public.conteudo values ('fa', 'achado', '{}') on conflict do nothing;

-- visitante
select t.como('anon');
select t.nega('select * from public.' || x, 'visitante não lê ' || x) from unnest(array['lista_espera','assinaturas','pagamentos','avisos_pagamento','assinaturas_validas','conteudo','progresso']) x;
select t.nega($$insert into public.lista_espera values (gen_random_uuid(), 'x@x.com', 'Outro')$$, 'visitante não grava direto na lista');
select t.nega($$select public.aplica_aviso('{}')$$, 'visitante não aplica pagamento');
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
select t.nega($$insert into public.assinaturas (checkout, email, origem) values ('x', 'ana@exemplo.com', 'cortesia')$$, 'conta não cria assinatura');
select t.nega($$select public.da_cortesia('ana@exemplo.com', 12)$$, 'conta não dá cortesia');
reset role;

-- compra
select t.pedido('C1', 'ana@exemplo.com', true);
select t.como('authenticated', '00000000-0000-0000-0000-00000000000a'); select t.eh(not public.tem_acesso(), 'abrir a página de pagamento não dá acesso'); reset role;
select t.eh(t.aviso('e1', 'pago', 'C1', now(), 'P1') = 'pago', 'compra aprovada');
select t.eh(t.aviso('e1', 'pago', 'C1', now(), 'P1') = 'repetido', 'aviso repetido não conta duas vezes');
select t.eh(t.aviso('e0', 'pago', 'de-outro-produto', now(), 'P0') = 'desconhecido', 'venda de outro produto não dá acesso');
select t.eh(public.vagas_fundador() = 99, 'uma vaga de fundador usada');
select t.como('authenticated', '00000000-0000-0000-0000-00000000000a');
select t.eh((select count(*) > 0 from public.conteudo), 'assinante lê o conteúdo');
select t.eh((select renova and fundador and ate > now() + interval '1 year' from public.minha_assinatura()), 'assinatura ativa, fundadora e com folga');
insert into public.progresso (dados) values ('{"a":1}');
select t.nega($$insert into public.conteudo values ('x', 'achado', '{}')$$, 'assinante não altera o conteúdo');
select t.nega($$insert into public.progresso values ('00000000-0000-0000-0000-00000000000b', '{}')$$, 'assinante não grava no progresso de outro');
select t.nega($$select * from public.assinaturas_validas$$, 'assinante não vê a lista de assinantes');
reset role;
select t.como('authenticated', '00000000-0000-0000-0000-00000000000b');
select t.eh((select count(*) = 0 from public.conteudo) and (select count(*) = 0 from public.progresso), 'outra conta não vê conteúdo nem progresso alheio');
reset role;

-- cancelamento, disputa e reembolso
select t.eh(public.aplica_aviso(jsonb_build_object('id', 'e2', 'tipo', 'cancelado', 'checkout', null, 'externa', 'subs_C1', 'quando', now())) = 'cancelado', 'cancelamento sem os dados da compra também é reconhecido');
select t.como('authenticated', '00000000-0000-0000-0000-00000000000a'); select t.eh((select not renova from public.minha_assinatura()), 'quem cancela usa até o fim do período'); reset role;
select t.aviso('d2', 'disputa_ganha', 'C1', now() + interval '2 minutes'), t.aviso('d1', 'disputa', 'C1', now() + interval '1 minute');
select t.como('authenticated', '00000000-0000-0000-0000-00000000000a'); select t.eh(public.tem_acesso(), 'aviso antigo de disputa não derruba uma disputa já ganha'); reset role;
select t.aviso('d3', 'disputa', 'C1', now() + interval '3 minutes');
select t.como('authenticated', '00000000-0000-0000-0000-00000000000a'); select t.eh(not public.tem_acesso(), 'disputa aberta suspende'); reset role;
select t.aviso('d4', 'disputa_ganha', 'C1', now() + interval '4 minutes');
select t.eh(t.aviso('e3', 'devolvido', 'C1', now() + interval '5 minutes') = 'devolvido', 'reembolso');
select t.aviso('e4', 'pago', 'C1', now(), 'P1b');
select t.eh(public.vagas_fundador() = 100, 'reembolso devolve a vaga');
select t.como('authenticated', '00000000-0000-0000-0000-00000000000a');
select t.eh((select count(*) = 0 from public.conteudo), 'reembolso corta o acesso, mesmo com aviso atrasado depois');
reset role;

-- renovação, vencimento, cortesia, e-mail não confirmado
select t.pedido('C3', 'bia@exemplo.com'); select t.aviso('e7', 'pago', 'C3', now() - interval '13 months', 'P3');
select t.como('authenticated', '00000000-0000-0000-0000-00000000000b'); select t.eh(not public.tem_acesso(), 'período vencido não dá acesso'); reset role;
select t.aviso('e8', 'pago', 'C3', now(), 'P4');
select t.como('authenticated', '00000000-0000-0000-0000-00000000000b'); select t.eh(public.tem_acesso(), 'renovação volta a liberar'); reset role;
select t.eh(t.aviso('e9', 'falhou', 'C3') = 'ignorado', 'evento sem efeito só fica registrado');
select public.da_cortesia('ana2@exemplo.com', 1);
select t.como('authenticated', '00000000-0000-0000-0000-00000000000c'); select t.eh(not public.tem_acesso(), 'e-mail não confirmado não recebe acesso'); reset role;
update auth.users set email_confirmed_at = now() where email = 'ana2@exemplo.com';
select t.como('authenticated', '00000000-0000-0000-0000-00000000000c'); select t.eh((select origem = 'cortesia' and not renova from public.minha_assinatura()), 'cortesia libera sem renovação'); reset role;

-- limite de fundadores
select t.pedido('F' || i, 'f' || i || '@exemplo.com', true), t.aviso('f' || i, 'pago', 'F' || i, now(), 'PF' || i) from generate_series(1, 100) i;
select t.eh(public.vagas_fundador() = 0, 'as vagas de fundador acabam em 100');

-- apagar conta
select t.como('authenticated', '00000000-0000-0000-0000-00000000000a'); select public.apagar_minha_conta(); reset role;
select t.eh(not exists (select 1 from auth.users where email = 'Ana@exemplo.com') and not exists (select 1 from public.progresso), 'apagar a conta leva o login e o progresso');
