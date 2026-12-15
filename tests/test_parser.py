import pytest

from parser import parse_alternativa, parse_gramatica


def test_alternativa():
    assert parse_alternativa("aSb") == ["a", "S", "b"]
    assert parse_alternativa(" a S b ") == ["a", "S", "b"]
    assert parse_alternativa("ε") == []
    assert parse_alternativa("") == []
    assert parse_alternativa("e") == []
    # ε e e dentro de uma alternativa são descartados, nunca viram terminais
    assert parse_alternativa("aeb") == ["a", "b"]
    assert parse_alternativa("aεSb") == ["a", "S", "b"]


def test_gramatica():
    texto = "S -> AB\nA -> a | ε\n\nB -> b S | c\nA -> d"
    inicial, producoes, nao_terminais, terminais = parse_gramatica(texto)
    assert inicial == "S"
    assert producoes == {
        "S": [["A", "B"]],
        "A": [["a"], [], ["d"]],
        "B": [["b", "S"], ["c"]],
    }
    assert nao_terminais == {"S", "A", "B"}
    assert terminais == {"a", "b", "c", "d"}


@pytest.mark.parametrize("texto", ["", "   \n  ", "-> a", "S aSb"])
def test_entradas_invalidas(texto):
    with pytest.raises(ValueError):
        parse_gramatica(texto)
