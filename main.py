import argparse
import itertools
import json
import os
import shutil

from conversor import converter, imprimir_ap, mostrar
from glc import GLC, glc_de_dict
from parser import parse_gramatica
from visualizacao import ap_para_dot, salvar


def ler_glc(caminho):
    """lê a gramática de um JSON (formato do README) ou de um texto com uma
    produção por linha, como `S -> aSb | ε`"""
    with open(caminho, encoding="utf-8") as f:
        if caminho.endswith(".json"):
            return glc_de_dict(json.load(f))
        inicial, producoes, _, _ = parse_gramatica(f.read())
        return GLC(inicial, producoes)


def ap_para_dict(ap):
    """AP em JSON; ε aparece como "ε" """
    return {
        "estados": sorted(ap.estados),
        "alfabeto": sorted(ap.alfabeto),
        "alfabeto_pilha": sorted(ap.alfabeto_pilha),
        "inicial": ap.inicial,
        "pilha_inicial": ap.pilha_inicial,
        "aceitacao": "pilha vazia",
        "transicoes": [
            {"estado": q, "entrada": mostrar(entrada), "topo": topo,
             "destino": destino, "empilha": mostrar(empilha)}
            for (q, entrada, topo), (destino, empilha) in ap.transicoes
        ],
    }


def cadeias(alfabeto, tamanho_max):
    """todas as cadeias sobre o alfabeto com tamanho de 0 até tamanho_max"""
    alfabeto = sorted(alfabeto)
    for n in range(tamanho_max + 1):
        for tupla in itertools.product(alfabeto, repeat=n):
            yield "".join(tupla)


def verificar_equivalencia(glc, ap, tamanho_max):
    """compara o AP com o que a gramática gera, em todas as cadeias até
    tamanho_max; retorna (total, divergencias)"""
    linguagem = glc.linguagem(tamanho_max)
    total = 0
    divergencias = []
    for w in cadeias(glc.terminais, tamanho_max):
        total += 1
        if ap.aceita(w) != (w in linguagem):
            divergencias.append(w)
    return total, divergencias


def main():
    parser = argparse.ArgumentParser(description="converte uma GLC em autômato de pilha")
    parser.add_argument("entrada", help="arquivo com a gramática (.json ou texto)")
    parser.add_argument("-o", "--saida", default="saida",
                        help="pasta onde salvar o AP e o desenho (padrão: saida)")
    parser.add_argument("-n", "--tamanho", type=int, default=6,
                        help="tamanho máximo das cadeias testadas (padrão: 6)")
    parser.add_argument("-c", "--cadeia", action="append", default=[],
                        help="cadeia extra para testar (pode repetir)")
    args = parser.parse_args()

    glc = ler_glc(args.entrada)
    ap, tabela = converter(glc)

    print("Gramática:\n")
    print(glc)
    print("\nAutômato de pilha:\n")
    print(imprimir_ap(ap, tabela))

    os.makedirs(args.saida, exist_ok=True)
    nome = os.path.splitext(os.path.basename(args.entrada))[0]
    base = os.path.join(args.saida, nome)

    with open(f"{base}_ap.json", "w", encoding="utf-8") as f:
        json.dump(ap_para_dict(ap), f, ensure_ascii=False, indent=2)
    gerados = [f"{base}_ap.json"]
    gerados += salvar(ap_para_dot(ap), f"{base}_ap")

    print("\nArquivos gerados:")
    for g in gerados:
        print(f"  {g}")
    if not shutil.which("dot"):
        print("  (Graphviz não encontrado: instale-o para gerar o SVG)")

    total, divergencias = verificar_equivalencia(glc, ap, args.tamanho)
    print(f"\nEquivalência: {total} cadeias de tamanho até {args.tamanho} testadas, "
          f"{len(divergencias)} divergência(s).")
    for w in divergencias:
        print(f"  divergiu em {mostrar(w)!r}")

    for w in args.cadeia:
        r_glc = w in glc.linguagem(len(w))
        r_ap = ap.aceita(w)
        status = "ok" if r_glc == r_ap else "DIVERGE"
        print(f"  {mostrar(w)!r}: GLC={'gera' if r_glc else 'não gera'}, "
              f"AP={'aceita' if r_ap else 'rejeita'} [{status}]")

    return 1 if divergencias else 0


if __name__ == "__main__":
    raise SystemExit(main())
