-- Muda a cada troca de senha: sessões abertas com a versão anterior deixam de valer
alter table conta add column versao_da_senha integer default 0 not null;
