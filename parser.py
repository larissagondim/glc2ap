EPSILON = {"ε", "e", ""}

def parse_alternativa(texto):
    # recebe uma alternativa, ex: 'aSb', e devolve a lista de símbolos ['a', 'S', 'b']. se for vazio, devolve lista vazia []
    texto = texto.strip()
    if texto in EPSILON:
        return []
    # cada símbolo é um caractere
    # ignora espaços internos como em 'a S b'
    # ε no meio de uma alternativa não muda nada (aεb = ab), então 'ε' e 'e'
    # nunca viram terminais
    return [c for c in texto if not c.isspace() and c not in EPSILON]

def parse_gramatica(texto):
    # devolve (inicial, producoes, nao_terminais, terminais).
    # producoes é um dicionario no formato {'S': [['a', 'S', 'b'], []]}
    producoes = {}
    inicial = None

    for linha in texto.splitlines():
        linha = linha.strip()
        if not linha:
            continue
        if '->' not in linha:
            raise ValueError(f"Linha sem '->': {linha!r}")

        esquerda, direita = linha.split('->', 1)
        esquerda = esquerda.strip()
        if not esquerda:
            raise ValueError(f"Lado esquerdo vazio: {linha!r}")

        if inicial is None:
            inicial = esquerda

        alternativas = [parse_alternativa(alt) for alt in direita.split('|')]
        # setdefault + extend permite o mesmo não-terminal em várias linhas
        producoes.setdefault(esquerda, []).extend(alternativas)

    if inicial is None:
        raise ValueError("Gramática vazia")

    nao_terminais = set(producoes)
    terminais = {
        simbolo
        for alternativas in producoes.values()
        for alt in alternativas
        for simbolo in alt
        if simbolo not in nao_terminais
    }

    return inicial, producoes, nao_terminais, terminais