from parser import parse_alternativa


class GLC:
    """gramática livre de contexto

    producoes: {nao_terminal: [alternativas]}
        cada alternativa é uma lista de símbolos de um caractere; a lista vazia
        representa ε. ex: {'S': [['a', 'S', 'b'], []]} é S -> aSb | ε
    os não-terminais são os lados esquerdos; todo o resto é terminal.
    """

    def __init__(self, inicial, producoes):
        if not producoes:
            raise ValueError("gramática sem produções")
        if inicial not in producoes:
            raise ValueError(f"símbolo inicial {inicial!r} não tem produções")

        self.inicial = inicial
        self.producoes = {A: [list(alt) for alt in alts] for A, alts in producoes.items()}
        self.nao_terminais = set(self.producoes)
        self.terminais = {
            s
            for alts in self.producoes.values()
            for alt in alts
            for s in alt
            if s not in self.nao_terminais
        }

    def linguagem(self, tamanho_max):
        """todas as cadeias geradas pela gramática com tamanho até tamanho_max.

        não usa o autômato: calcula, por ponto fixo, o conjunto de cadeias curtas
        que cada não-terminal gera. serve de gabarito para testar o AP.
        """
        gera = {A: set() for A in self.nao_terminais}
        mudou = True
        while mudou:
            mudou = False
            for A, alts in self.producoes.items():
                for alt in alts:
                    cadeias = {""}
                    for s in alt:
                        opcoes = gera[s] if s in self.nao_terminais else {s}
                        cadeias = {x + y for x in cadeias for y in opcoes
                                   if len(x) + len(y) <= tamanho_max}
                        if not cadeias:
                            break
                    novas = cadeias - gera[A]
                    if novas:
                        gera[A] |= novas
                        mudou = True
        return gera[self.inicial]

    def __str__(self):
        linhas = []
        # inicial primeiro, depois os outros na ordem em que apareceram
        for A in [self.inicial] + [B for B in self.producoes if B != self.inicial]:
            alts = " | ".join("".join(alt) if alt else "ε" for alt in self.producoes[A])
            linhas.append(f"{A} -> {alts}")
        return "\n".join(linhas)


def glc_de_dict(dados):
    """cria uma GLC a partir do formato JSON descrito no README:
    {"inicial": "S", "producoes": {"S": ["aSb", "ε"]}}
    sem "inicial", usa o primeiro não-terminal listado"""
    producoes = {
        A.strip(): [parse_alternativa(alt) for alt in alts]
        for A, alts in dados["producoes"].items()
    }
    inicial = dados.get("inicial") or next(iter(producoes), None)
    return GLC(inicial, producoes)
