import glob
import os
import random
import re

import pytest

from conversor import converter
from glc import GLC
from main import cadeias, ler_glc, verificar_equivalencia

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXEMPLOS = sorted(glob.glob(os.path.join(RAIZ, "exemplos", "*.json"))
                  + glob.glob(os.path.join(RAIZ, "exemplos", "*.txt")))


def exemplo(nome):
    return ler_glc(os.path.join(RAIZ, "exemplos", nome))


def assert_equivalentes(glc, tamanho_max=6):
    ap, _ = converter(glc)
    total, divergencias = verificar_equivalencia(glc, ap, tamanho_max)
    assert total > 0
    assert divergencias == []
    return ap


def balanceada(w):
    nivel = 0
    for c in w:
        nivel += 1 if c == "(" else -1
        if nivel < 0:
            return False
    return nivel == 0


@pytest.mark.parametrize("caminho", EXEMPLOS, ids=os.path.basename)
def test_exemplos(caminho):
    tamanho = 5 if caminho.endswith("glc3.json") else 7
    assert_equivalentes(ler_glc(caminho), tamanho)


def test_glc1_an_bn():
    ap = assert_equivalentes(exemplo("glc1.json"))
    for w in cadeias("ab", 8):
        n = len(w) // 2
        assert ap.aceita(w) == (w == "a" * n + "b" * n)


def test_glc2_parenteses():
    # S -> SS | (S) | ε faz a pilha crescer: é o caso que exige a poda da simulação
    ap, _ = converter(exemplo("glc2.json"))
    for w in cadeias("()", 8):
        assert ap.aceita(w) == balanceada(w)


def test_glc3_expressoes():
    # recursão à esquerda (E -> E+T) não pode travar a simulação
    ap = assert_equivalentes(exemplo("glc3.json"), tamanho_max=5)
    assert ap.aceita("a+a*(a+a)")
    assert not ap.aceita("a+*a")
    assert not ap.aceita("(a")


def test_glc4_palindromos():
    ap = assert_equivalentes(exemplo("glc4.json"))
    for w in cadeias("ab", 8):
        assert ap.aceita(w) == (w == w[::-1])


def test_transicoes_do_conversor():
    glc = GLC("S", {"S": [["a", "S", "b"], []]})
    ap, tabela = converter(glc)
    assert set(ap.transicoes) == {
        (("q", "", "S"), ("q", "aSb")),
        (("q", "", "S"), ("q", "")),
        (("q", "a", "a"), ("q", "")),
        (("q", "b", "b"), ("q", "")),
    }
    assert ap.estados == {"q"}
    assert ap.pilha_inicial == "S"
    assert len(tabela) == 4


def test_nao_terminal_que_nao_gera_nada():
    # A nunca termina, então S -> aA não gera nada; só "b" é aceita
    glc = GLC("S", {"S": [["a", "A"], ["b"]], "A": [["a", "A"]]})
    ap = assert_equivalentes(glc)
    assert ap.aceita("b")
    assert not ap.aceita("aa")


def test_simbolo_inicial_sem_producao():
    with pytest.raises(ValueError):
        GLC("X", {"S": [["a"]]})


def _glc_aleatoria(rng):
    nao_terminais = ["S", "A", "B"][: rng.randint(1, 3)]
    simbolos = nao_terminais + ["a", "b"]
    producoes = {
        A: [[rng.choice(simbolos) for _ in range(rng.randint(0, 3))]
            for _ in range(rng.randint(1, 3))]
        for A in nao_terminais
    }
    return GLC("S", producoes)


@pytest.mark.parametrize("semente", range(200))
def test_glcs_aleatorias(semente):
    assert_equivalentes(_glc_aleatoria(random.Random(semente)), tamanho_max=5)
