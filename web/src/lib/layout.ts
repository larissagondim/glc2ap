// layout.ts: geometria do desenho do AP (gerado com auxílio do Claude).
// O AP vindo de uma GLC tem um estado só, então o desenho é fixo: o estado no
// centro, um laço em cima com os movimentos ε (produções) e um laço embaixo
// com as leituras de terminais. As posições de TODOS os rótulos são
// calculadas uma vez, sobre o AP completo, para nada mudar de lugar entre um
// passo e outro. Puro, sem DOM.
import type { AP, TransicaoAP } from "../types";
import { rotuloTransicao } from "./texto";

export const RAIO = 30;
const ALTURA_LACO = 56;
const LINHA = 26; // distância entre rótulos empilhados
const LARGURA_CARACTERE = 11; // fonte mono de 18 unidades
const ESPACO_ENTRADA = 120; // seta de entrada e o rótulo "pilha: S"

export interface Ponto { x: number; y: number }

export interface RotuloPosicionado extends Ponto {
  /** índice em ap.transicoes */
  indice: number;
  texto: string;
}

export interface Laco {
  lado: "cima" | "baixo";
  d: string;
  rotulos: RotuloPosicionado[];
}

export interface DesenhoAP {
  centro: Ponto;
  lacos: Laco[];
  viewBox: { x: number; y: number; largura: number; altura: number };
}

const ehMovimentoEps = (t: TransicaoAP): boolean => t.entrada === "ε";

function laco(lado: "cima" | "baixo", transicoes: { t: TransicaoAP; indice: number }[]): Laco {
  const s = lado === "cima" ? -1 : 1;
  const a1 = s * Math.PI / 2 - 0.6;
  const a2 = s * Math.PI / 2 + 0.6;
  const ini = { x: RAIO * Math.cos(a1), y: RAIO * Math.sin(a1) };
  const fim = { x: RAIO * Math.cos(a2), y: RAIO * Math.sin(a2) };
  const ponta = s * (RAIO + ALTURA_LACO);
  // as duas pontas do laço: a seta sai pela direita e volta pela esquerda
  const [de, para] = ini.x > fim.x ? [ini, fim] : [fim, ini];
  const d = `M${de.x},${de.y} C${44},${ponta} ${-44},${ponta} ${para.x},${para.y}`;
  // ponto mais externo da curva de Bézier, onde começa a pilha de rótulos
  const extremo = s * (RAIO + ALTURA_LACO * 0.75);
  // em cima, o primeiro rótulo fica no alto e o último colado ao laço: a
  // lista é lida de cima para baixo na ordem em que as transições surgem
  const n = transicoes.length;
  const rotulos = transicoes.map(({ t, indice }, i) => ({
    indice,
    texto: rotuloTransicao(t),
    x: 0,
    y: lado === "cima" ? extremo - (n - i) * LINHA + LINHA / 2 - 4 : extremo + (i + 1) * LINHA - LINHA / 2 + 4,
  }));
  return { lado, d, rotulos };
}

export function desenharAP(ap: AP): DesenhoAP {
  const comIndice = ap.transicoes.map((t, indice) => ({ t, indice }));
  const lacos = [
    laco("cima", comIndice.filter(({ t }) => ehMovimentoEps(t))),
    laco("baixo", comIndice.filter(({ t }) => !ehMovimentoEps(t))),
  ].filter((l) => l.rotulos.length > 0);

  const todos = lacos.flatMap((l) => l.rotulos);
  const meiaLargura = Math.max(RAIO + 30, ...todos.map((r) => (r.texto.length * LARGURA_CARACTERE) / 2 + 12));
  const ys = todos.map((r) => r.y);
  const minY = Math.min(-RAIO - ALTURA_LACO, ...ys) - LINHA / 2 - 6;
  const maxY = Math.max(RAIO + ALTURA_LACO, ...ys) + LINHA / 2 + 6;
  const minX = -Math.max(meiaLargura, RAIO + ESPACO_ENTRADA);
  const maxX = meiaLargura;
  return {
    centro: { x: 0, y: 0 },
    lacos,
    viewBox: { x: minX, y: minY, largura: maxX - minX, altura: maxY - minY },
  };
}

export const xEntrada = (): { de: number; ate: number } => ({ de: -RAIO - ESPACO_ENTRADA + 8, ate: -RAIO - 1 });
