-- As ações são fictícias e ficam no código (enum Acao)
create table acao_favorita (
    conta_numero integer     not null references conta (numero),
    codigo       varchar(10) not null,
    primary key (conta_numero, codigo)
);
