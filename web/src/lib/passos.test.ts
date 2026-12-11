// passos.test.ts: testes da camada de dados (gerado com auxílio do Claude).
// Confere que os passos exportados pelo Python reconstroem exatamente o AP
// exportado, que a origem de cada passo bate com a gramática, e que os
// caminhos de aceitação são coerentes com as transições do AP.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { Exemplo } from "../types";
import { validarExemplo } from "../data/examples";
import { apParcial, indexarPassos } from "./passos";
import { criarPlayer, playerReducer, rotuloPasso } from "../hooks/usePlayer";

const PASTA = fileURLToPath(new URL("../../dados", import.meta.url));
const ler = (nome: string): Exemplo =>
  validarExemplo(JSON.parse(readFileSync(join(PASTA, `${nome}.json`), "utf-8")), nome);

const todos = readdirSync(PASTA)
  .filter((f) => f.endsWith(".json") && f !== "indice.json")
  .map((f) => f.replace(/\.json$/, ""));

describe("glc1 (aⁿbⁿ, exemplo do README)", () => {
  const ex = ler("glc1");

  it("os passos reconstroem o AP esperado", () => {
    expect(apParcial(ex, ex.passos.length - 1)).toEqual({
      estados: ["q"],
      alfabeto: ["a", "b"],
      alfabeto_pilha: ["S", "a", "b"],
      inicial: "q",
      pilha_inicial: "S",
      aceitacao: "pilha vazia",
      transicoes: [
        { estado: "q", entrada: "ε", topo: "S", destino: "q", empilha: "aSb" },
        { estado: "q", entrada: "ε", topo: "S", destino: "q", empilha: "ε" },
        { estado: "q", entrada: "a", topo: "a", destino: "q", empilha: "ε" },
        { estado: "q", entrada: "b", topo: "b", destino: "q", empilha: "ε" },
      ],
    });
  });

  it("o total de passos é o que a interface mostra", () => {
    // 1 (início) + 2 produções + 2 terminais + 1 (fim)
    expect(ex.passos.length).toBe(6);
    let s = criarPlayer(ex.passos.length);
    expect(rotuloPasso(s)).toBe("Passo 1 / 6");
    s = playerReducer(s, { tipo: "ultimo" });
    expect(rotuloPasso(s)).toBe("Passo 6 / 6");
    s = playerReducer(s, { tipo: "proximo" });
    expect(s.indice).toBe(5); // não passa do último
  });

  it("o AP começa sem transições e cresce uma por passo", () => {
    for (let k = 0; k < ex.passos.length - 1; k++) {
      expect(apParcial(ex, k).transicoes).toHaveLength(k);
    }
  });

  it("aab é rejeitada e aabb tem caminho até a pilha vazia", () => {
    expect(ex.simulacao.aceita.aab).toBe(false);
    const c = ex.simulacao.caminhos.aabb;
    expect(c[0]).toEqual({ estado: "q", posicao: 0, pilha: "S", transicao: null });
    expect(c[c.length - 1]).toMatchObject({ posicao: 4, pilha: "" });
  });
});

describe.each(todos)("%s", (nome) => {
  const ex = ler(nome);

  it("tem 1 + |transições| + 1 passos", () => {
    expect(ex.passos.length).toBe(1 + ex.ap.transicoes.length + 1);
  });

  it("o AP reconstruído pelos passos é idêntico ao exportado pelo Python", () => {
    expect(apParcial(ex, ex.passos.length - 1)).toEqual(ex.ap);
  });

  it("cada produção e cada terminal vira exatamente uma transição", () => {
    const ind = indexarPassos(ex.passos);
    expect(Object.keys(ind.producaoEm).map(Number).sort((a, b) => a - b))
      .toEqual(ex.glc.producoes.map((_, i) => i));
    expect(Object.keys(ind.terminalEm).sort()).toEqual([...ex.glc.terminais].sort());
    for (const p of ex.passos) {
      if (p.tipo !== "transicao") continue;
      if (p.origem.tipo === "producao") {
        const pr = ex.glc.producoes[p.origem.producao];
        expect(p.transicao).toMatchObject({ entrada: "ε", topo: pr.esquerda, empilha: pr.direita });
      } else {
        expect(p.transicao).toMatchObject({ entrada: p.origem.simbolo, topo: p.origem.simbolo, empilha: "ε" });
      }
    }
  });

  it("cada caminho de aceitação segue as transições do AP", () => {
    // conferência dos dados, não parte da interface: cada configuração vem da
    // anterior aplicando a transição indicada
    for (const [w, caminho] of Object.entries(ex.simulacao.caminhos)) {
      expect(ex.simulacao.aceita[w]).toBe(true);
      expect(caminho[0]).toMatchObject({ posicao: 0, pilha: ex.ap.pilha_inicial, transicao: null });
      for (let i = 1; i < caminho.length; i++) {
        const antes = caminho[i - 1];
        const depois = caminho[i];
        const t = ex.ap.transicoes[depois.transicao as number];
        const empilha = t.empilha === "ε" ? "" : t.empilha;
        expect(antes.pilha[0]).toBe(t.topo);
        expect(depois.pilha).toBe(empilha + antes.pilha.slice(1));
        expect(depois.posicao).toBe(antes.posicao + (t.entrada === "ε" ? 0 : 1));
        if (t.entrada !== "ε") expect(w[antes.posicao]).toBe(t.entrada);
      }
      expect(caminho[caminho.length - 1]).toMatchObject({ posicao: w.length, pilha: "" });
    }
  });
});

describe("validação dos dados", () => {
  it("rejeita arquivo fora do formato com mensagem clara", () => {
    expect(() => validarExemplo([], "x")).toThrow("x.json: não é um objeto JSON");
    const semPassos = { ...ler("glc1"), passos: [] };
    expect(() => validarExemplo(semPassos, "x")).toThrow('campo "passos" vazio ou ausente');
  });
});
