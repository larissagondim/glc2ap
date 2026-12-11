from collections import deque

VAZIO = ""  # movimento ε (não lê nada) e "não empilha nada"


class AP:
    """autômato de pilha que aceita por pilha vazia

    transicoes: lista de ((estado, entrada, topo), (destino, empilha))
        entrada == "" é um movimento ε. `empilha` é uma string com o topo na
        primeira posição: empilhar "aSb" deixa `a` no topo.
    """

    def __init__(self, estados, alfabeto, alfabeto_pilha, transicoes, inicial, pilha_inicial):
        self.estados = set(estados)
        self.alfabeto = set(alfabeto)
        self.alfabeto_pilha = set(alfabeto_pilha)
        self.transicoes = list(transicoes)
        self.inicial = inicial
        self.pilha_inicial = pilha_inicial

        if self.inicial not in self.estados:
            raise ValueError("estado inicial não pertence aos estados")
        if pilha_inicial not in self.alfabeto_pilha:
            raise ValueError("símbolo inicial da pilha não pertence ao alfabeto da pilha")

        # agrupa por (estado, topo) para não varrer a lista toda a cada passo
        self._por_topo = {}
        for (q, entrada, topo), (destino, empilha) in self.transicoes:
            self._por_topo.setdefault((q, topo), []).append((entrada, destino, empilha))

        self._custo = self._custo_minimo()

    def _custo_minimo(self):
        """para cada símbolo da pilha, o menor número de símbolos da entrada que
        precisam ser lidos para tirá-lo da pilha (infinito se nunca sai).

        no AP vindo de uma GLC, é o tamanho da menor cadeia que o não-terminal gera.
        ignora os estados, então é sempre uma estimativa por baixo: serve para podar
        a busca sem nunca descartar um caminho que aceitaria.
        """
        custo = {X: float("inf") for X in self.alfabeto_pilha}
        mudou = True
        while mudou:
            mudou = False
            for (_, entrada, topo), (_, empilha) in self.transicoes:
                c = len(entrada) + sum(custo.get(X, float("inf")) for X in empilha)
                if c < custo.get(topo, float("inf")):
                    custo[topo] = c
                    mudou = True
        return custo

    def aceita(self, cadeia, folga=None):
        """retorna True se algum caminho lê a cadeia toda e esvazia a pilha.

        busca em largura nas configurações (estado, posição na cadeia, pilha).
        duas podas:
        - o custo mínimo da pilha não pode passar do que falta ler (exata);
        - a pilha não pode ter mais que (o que falta ler + folga) símbolos. sem
          isso, gramáticas como S -> SS | ε empilham S para sempre. a folga
          padrão cobre os exemplos do projeto, mas é um limite prático, não um
          resultado teórico: aumente-a se suspeitar de uma rejeição errada.
        """
        if folga is None:
            maior = max((len(e) for _, (_, e) in self.transicoes), default=1)
            folga = len(self.alfabeto_pilha) * maior

        inicio = (self.inicial, 0, self.pilha_inicial)
        fila = deque([inicio])
        vistos = {inicio}
        while fila:
            q, i, pilha = fila.popleft()
            restante = len(cadeia) - i
            if not pilha:
                if restante == 0:
                    return True
                continue

            topo, resto = pilha[0], pilha[1:]
            for entrada, destino, empilha in self._por_topo.get((q, topo), []):
                if entrada == VAZIO:
                    j = i
                elif i < len(cadeia) and cadeia[i] == entrada:
                    j = i + 1
                else:
                    continue

                nova = empilha + resto
                falta = len(cadeia) - j
                if len(nova) > falta + folga:
                    continue
                if sum(self._custo.get(X, float("inf")) for X in nova) > falta:
                    continue

                config = (destino, j, nova)
                if config not in vistos:
                    vistos.add(config)
                    fila.append(config)
        return False
