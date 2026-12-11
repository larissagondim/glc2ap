"""ponte Python → site (arquivo gerado com auxílio do Claude; revisado pelo grupo)

roda a conversão GLC → AP para cada arquivo de exemplos/*.json e grava, em
web/dados/:
  - <nome>.json : a GLC, o AP, os passos da construção (uma transição por
                  passo, na mesma ordem da tabela de conversor.converter) e a
                  simulação do AP pré-calculada para a interface;
  - indice.json : lista dos exemplos.

o AP e as transições vêm de conversor.converter; aqui só se registra de onde
cada transição veio. o caminho de aceitação de cada cadeia é calculado com a
mesma busca de AP.aceita, guardando de onde veio cada configuração, e o
resultado é conferido com ap.aceita (asserts).

uso: python gerar_passos.py
"""
import glob
import json
import os
from collections import deque

from ap import VAZIO
from conversor import converter, formatar_transicao, mostrar
from main import ap_para_dict, cadeias, ler_glc, verificar_equivalencia

RAIZ = os.path.dirname(os.path.abspath(__file__))
PASTA_EXEMPLOS = os.path.join(RAIZ, "exemplos")
PASTA_DADOS = os.path.join(RAIZ, "web", "dados")

# a interface testa cadeias com resultados pré-calculados; limita o volume
MAX_CADEIAS = 4000
MAX_TAMANHO = 8


def ordem_nao_terminais(glc):
    """inicial primeiro, depois na ordem em que apareceram (como GLC.__str__)"""
    return [glc.inicial] + [A for A in glc.producoes if A != glc.inicial]


def transicao_para_dict(transicao):
    """mesmo formato de main.ap_para_dict: ε aparece como "ε" """
    (q, entrada, topo), (destino, empilha) = transicao
    return {"estado": q, "entrada": mostrar(entrada), "topo": topo,
            "destino": destino, "empilha": mostrar(empilha)}


def gerar_passos(glc, ap, tabela):
    """passo 0 é o AP sem transições; depois um passo por linha da tabela de
    converter() (produções e depois terminais, na mesma ordem); por fim, o
    resumo. cada passo de transição diz de onde ela veio"""
    passos = [{
        "tipo": "inicio",
        "estado": ap.inicial,
        "pilha_inicial": ap.pilha_inicial,
    }]

    # índice de cada produção na lista exportada em "glc.producoes"
    indice_producao = {}
    for A, alts in glc.producoes.items():
        for alt in alts:
            indice_producao[(A, "".join(alt))] = len(indice_producao)

    for i, (transicao, origem) in enumerate(tabela):
        assert transicao == ap.transicoes[i]
        (_, entrada, topo), (_, empilha) = transicao
        passo = {
            "tipo": "transicao",
            "indice": i,
            "transicao": transicao_para_dict(transicao),
            "texto": formatar_transicao(transicao),
            "origem_texto": origem,
        }
        if entrada == VAZIO:
            # δ(q, ε, A) = (q, α) vem da produção A -> α
            passo["origem"] = {"tipo": "producao", "producao": indice_producao[(topo, empilha)],
                               "esquerda": topo, "direita": mostrar(empilha)}
        else:
            # δ(q, a, a) = (q, ε) vem do terminal a
            assert entrada == topo and empilha == VAZIO
            passo["origem"] = {"tipo": "terminal", "simbolo": entrada}
        passos.append(passo)

    n_prod = sum(1 for p in passos if p.get("origem", {}).get("tipo") == "producao")
    passos.append({
        "tipo": "fim",
        "n_producoes": n_prod,
        "n_terminais": len(glc.terminais),
        "n_transicoes": len(ap.transicoes),
    })
    return passos


def caminho_aceitacao(ap, cadeia):
    """sequência de configurações (estado, posição, pilha) do início até a
    pilha vazia, ou None se a cadeia é rejeitada.

    é a busca em largura de AP.aceita, com as mesmas duas podas (custo mínimo
    e tamanho da pilha), guardando de qual configuração e por qual transição
    cada uma foi alcançada. por ser em largura, o caminho achado é o mais curto.
    ap._custo é só lido, para a poda ser idêntica à da simulação."""
    maior = max((len(e) for _, (_, e) in ap.transicoes), default=1)
    folga = len(ap.alfabeto_pilha) * maior

    inicio = (ap.inicial, 0, ap.pilha_inicial)
    veio_de = {inicio: None}
    fila = deque([inicio])
    while fila:
        config = fila.popleft()
        q, i, pilha = config
        if not pilha:
            if i == len(cadeia):
                break
            continue
        topo, resto = pilha[0], pilha[1:]
        for k, ((origem, entrada, t), (destino, empilha)) in enumerate(ap.transicoes):
            if origem != q or t != topo:
                continue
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
            if sum(ap._custo.get(X, float("inf")) for X in nova) > falta:
                continue
            prox = (destino, j, nova)
            if prox not in veio_de:
                veio_de[prox] = (config, k)
                fila.append(prox)
    else:
        return None

    caminho = []
    atual = config
    while atual is not None:
        anterior = veio_de[atual]
        q, i, pilha = atual
        caminho.append({"estado": q, "posicao": i, "pilha": pilha,
                        "transicao": anterior[1] if anterior else None})
        atual = anterior[0] if anterior else None
    caminho.reverse()
    return caminho


def tamanho_simulacao(alfabeto):
    """maior tamanho de cadeia cujo total de cadeias cabe em MAX_CADEIAS"""
    total, n = 1, 0
    while n < MAX_TAMANHO and total + len(alfabeto) ** (n + 1) <= MAX_CADEIAS:
        n += 1
        total += len(alfabeto) ** n
    return n


def simular(glc, ap, tamanho_max):
    """para cada cadeia até tamanho_max: aceita ou não e, se aceita, o
    caminho de aceitação. conferido com ap.aceita e com a linguagem da GLC"""
    linguagem = glc.linguagem(tamanho_max)
    aceita, caminhos = {}, {}
    for w in cadeias(glc.terminais, tamanho_max):
        caminho = caminho_aceitacao(ap, w)
        aceita[w] = caminho is not None
        assert aceita[w] == ap.aceita(w) == (w in linguagem), w
        if caminho:
            caminhos[w] = caminho

    # sugestões para a interface: aceitas de tamanhos variados e, para cada
    # uma, uma cadeia rejeitada parecida (sem o último símbolo, ou com os dois
    # últimos trocados), que mostra o AP falhando "por pouco"
    aceitas = sorted((w for w in aceita if aceita[w] and w), key=lambda w: (len(w), w))
    escolhidas = []
    for w in [aceitas[0], aceitas[len(aceitas) // 2], aceitas[-1]] if aceitas else []:
        if w not in escolhidas:
            escolhidas.append(w)
    sugestoes = list(escolhidas)
    for w in escolhidas:
        for r in (w[:-1], w[:-2] + w[-1:] + w[-2:-1]):
            if r and not aceita[r] and r not in sugestoes:
                sugestoes.append(r)
                break
    return {"tamanho_max": tamanho_max, "aceita": aceita, "caminhos": caminhos,
            "sugestoes": sugestoes}


def exportar(caminho):
    with open(caminho, encoding="utf-8") as f:
        descricao = json.load(f).get("descricao", "")
    glc = ler_glc(caminho)
    ap, tabela = converter(glc)
    tamanho = tamanho_simulacao(glc.terminais)
    total, divergencias = verificar_equivalencia(glc, ap, tamanho)

    return {
        "nome": os.path.splitext(os.path.basename(caminho))[0],
        "descricao": descricao,
        "glc": {
            "inicial": glc.inicial,
            "nao_terminais": ordem_nao_terminais(glc),
            "terminais": sorted(glc.terminais),
            # na ordem de glc.producoes, a mesma em que converter() as percorre
            "producoes": [{"esquerda": A, "direita": mostrar("".join(alt))}
                          for A, alts in glc.producoes.items() for alt in alts],
        },
        "ap": ap_para_dict(ap),
        "passos": gerar_passos(glc, ap, tabela),
        "simulacao": simular(glc, ap, tamanho),
        "verificacao": {"tamanho_max": tamanho, "total": total,
                        "divergencias": divergencias},
    }


def main():
    os.makedirs(PASTA_DADOS, exist_ok=True)
    nomes = []
    for caminho in sorted(glob.glob(os.path.join(PASTA_EXEMPLOS, "*.json"))):
        dados = exportar(caminho)
        nomes.append(dados["nome"])
        with open(os.path.join(PASTA_DADOS, f"{dados['nome']}.json"), "w", encoding="utf-8") as f:
            json.dump(dados, f, ensure_ascii=False, separators=(",", ":"))
        v, s = dados["verificacao"], dados["simulacao"]
        print(f"{dados['nome']}: {len(dados['glc']['producoes'])} produções → "
              f"{len(dados['ap']['transicoes'])} transições, {len(dados['passos'])} passos, "
              f"{len(s['caminhos'])} de {len(s['aceita'])} cadeias aceitas (até {s['tamanho_max']}), "
              f"{len(v['divergencias'])} divergência(s)")

    with open(os.path.join(PASTA_DADOS, "indice.json"), "w", encoding="utf-8") as f:
        json.dump(nomes, f, ensure_ascii=False)


if __name__ == "__main__":
    main()
