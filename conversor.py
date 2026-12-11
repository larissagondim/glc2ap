from ap import AP, VAZIO

ESTADO = "q"


def mostrar(simbolo):
    """VAZIO aparece como ε na tela"""
    return simbolo if simbolo else "ε"


def converter(glc):
    """converte uma GLC em um AP equivalente (aceitação por pilha vazia),
    com um único estado q e a pilha começando com o símbolo inicial:

    - para cada produção A -> α:  δ(q, ε, A) = (q, α)
      troca o não-terminal do topo pelo lado direito (α vazio só desempilha A);
    - para cada terminal a:       δ(q, a, a) = (q, ε)
      lê a da entrada e desempilha o mesmo a.

    retorna (ap, tabela), em que tabela é uma lista de linhas
    (transição, origem), com origem dizendo de onde a transição veio.
    """
    tabela = []

    for A, alts in glc.producoes.items():
        for alt in alts:
            empilha = "".join(alt)
            transicao = ((ESTADO, VAZIO, A), (ESTADO, empilha))
            tabela.append((transicao, f"produção {A} -> {mostrar(empilha)}"))

    for a in sorted(glc.terminais):
        transicao = ((ESTADO, a, a), (ESTADO, VAZIO))
        tabela.append((transicao, f"terminal {a}"))

    ap = AP(
        estados={ESTADO},
        alfabeto=glc.terminais,
        alfabeto_pilha=glc.nao_terminais | glc.terminais,
        transicoes=[t for t, _ in tabela],
        inicial=ESTADO,
        pilha_inicial=glc.inicial,
    )
    return ap, tabela


def formatar_transicao(transicao):
    (q, entrada, topo), (destino, empilha) = transicao
    return f"δ({q}, {mostrar(entrada)}, {topo}) -> ({destino}, {mostrar(empilha)})"


def imprimir_ap(ap, tabela):
    """descrição do AP e das transições, com a origem de cada uma"""
    linhas = [
        f"Estados: {{{', '.join(sorted(ap.estados))}}}",
        f"Alfabeto de entrada: {{{', '.join(sorted(ap.alfabeto))}}}",
        f"Alfabeto da pilha: {{{', '.join(sorted(ap.alfabeto_pilha))}}}",
        f"Estado inicial: {ap.inicial}",
        f"Pilha inicial: {ap.pilha_inicial}",
        "Aceitação: pilha vazia",
        "",
        "Transições:",
    ]
    textos = [formatar_transicao(t) for t, _ in tabela]
    largura = max(len(t) for t in textos)
    for texto, (_, origem) in zip(textos, tabela):
        linhas.append(f"  {texto.ljust(largura)}   [{origem}]")
    return "\n".join(linhas)
