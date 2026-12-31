package br.com.bankcore.bolsa;

/** Empresas fictícias. Os códigos não têm número, então não se confundem com os da B3. */
public enum Acao {
    CDRO("Cedro Construções", "Construção", 18.40, 1.1),
    FARL("Farol Seguros", "Seguros", 33.75, 0.7),
    GRNL("Grão Nobre Alimentos", "Alimentos", 27.10, 0.8),
    JTBA("Jatobá Saúde", "Saúde", 46.30, 0.9),
    NUVM("Nuvem Alta Tecnologia", "Tecnologia", 92.60, 1.6),
    ONDM("Ondamar Telecom", "Telecomunicações", 14.85, 0.9),
    PTMR("Porto Maré Logística", "Logística", 21.55, 1.0),
    SRBL("Serra Bela Mineração", "Mineração", 61.20, 1.4),
    TRLH("Trilha Varejo", "Varejo", 9.70, 1.5),
    VLUZ("Vale da Luz Energia", "Energia", 38.90, 0.7);

    private final String nome;
    private final String setor;
    private final double precoBase;
    private final double volatilidade;

    Acao(String nome, String setor, double precoBase, double volatilidade) {
        this.nome = nome;
        this.setor = setor;
        this.precoBase = precoBase;
        this.volatilidade = volatilidade;
    }

    public String getNome() {
        return nome;
    }

    public String getSetor() {
        return setor;
    }

    double getPrecoBase() {
        return precoBase;
    }

    double getVolatilidade() {
        return volatilidade;
    }
}
