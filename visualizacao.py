import shutil
import subprocess

from conversor import mostrar


def _aspas(texto):
    return '"' + str(texto).replace('"', '\\"').replace("\n", "\\n") + '"'


def ap_para_dot(ap):
    """desenho do AP em DOT. cada transição vira o rótulo "entrada, topo / empilha";
    transições com mesma origem e destino ficam numa aresta só, uma por linha"""
    linhas = ["digraph AP {", "    rankdir=LR;", '    __inicio [shape=point, label=""];']

    for q in sorted(ap.estados):
        linhas.append(f"    {_aspas(q)} [shape=circle];")
    linhas.append(f"    __inicio -> {_aspas(ap.inicial)} "
                  f"[label={_aspas('pilha: ' + ap.pilha_inicial)}];")

    arestas = {}
    for (q, entrada, topo), (destino, empilha) in ap.transicoes:
        rotulo = f"{mostrar(entrada)}, {topo} / {mostrar(empilha)}"
        arestas.setdefault((q, destino), []).append(rotulo)

    for (origem, destino), rotulos in sorted(arestas.items()):
        linhas.append(f"    {_aspas(origem)} -> {_aspas(destino)} "
                      f"[label={_aspas(chr(10).join(rotulos))}];")

    linhas.append("}")
    return "\n".join(linhas) + "\n"


def salvar(dot, caminho_base):
    """salva `caminho_base`.dot e, se o Graphviz estiver instalado,
    `caminho_base`.svg. retorna a lista de arquivos gerados"""
    caminho_dot = f"{caminho_base}.dot"
    with open(caminho_dot, "w", encoding="utf-8") as f:
        f.write(dot)
    gerados = [caminho_dot]

    if shutil.which("dot"):
        caminho_svg = f"{caminho_base}.svg"
        subprocess.run(["dot", "-Tsvg", caminho_dot, "-o", caminho_svg], check=True)
        gerados.append(caminho_svg)
    return gerados
