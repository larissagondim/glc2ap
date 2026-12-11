// passos.ts: o que mostrar em cada passo (gerado com auxílio do Claude).
//
// Funções puras, sem DOM. NÃO constroem o AP nem simulam nada: a conversão
// já vem pronta do Python (lista de passos em web/dados/). Aqui só se lê essa
// lista para responder perguntas como "no passo k, quais transições já
// existem?" ou "qual produção está sendo convertida?".
import type { AP, Exemplo, Passo, TransicaoAP } from "../types";

/** transições exportadas até o passo k (inclusive), na ordem dos passos */
export function transicoesAte(passos: readonly Passo[], k: number): TransicaoAP[] {
  return passos.slice(0, k + 1).flatMap((p) => (p.tipo === "transicao" ? [p.transicao] : []));
}

/** AP com só o que já foi criado até o passo k */
export function apParcial(ex: Exemplo, k: number): AP {
  return { ...ex.ap, transicoes: transicoesAte(ex.passos, k) };
}

/** índice da transição criada no passo k (ou null) */
export const transicaoDoPasso = (p: Passo): number | null => (p.tipo === "transicao" ? p.indice : null);

/** índice da produção convertida no passo k (ou null) */
export const producaoDoPasso = (p: Passo): number | null =>
  p.tipo === "transicao" && p.origem.tipo === "producao" ? p.origem.producao : null;

/** terminal convertido no passo k (ou null) */
export const terminalDoPasso = (p: Passo): string | null =>
  p.tipo === "transicao" && p.origem.tipo === "terminal" ? p.origem.simbolo : null;

/** passo em que cada produção e cada terminal viram transição */
export interface Indices {
  producaoEm: Record<number, number>;
  terminalEm: Record<string, number>;
}

export function indexarPassos(passos: readonly Passo[]): Indices {
  const producaoEm: Record<number, number> = {};
  const terminalEm: Record<string, number> = {};
  passos.forEach((p, i) => {
    if (p.tipo !== "transicao") return;
    if (p.origem.tipo === "producao") producaoEm[p.origem.producao] = i;
    else terminalEm[p.origem.simbolo] = i;
  });
  return { producaoEm, terminalEm };
}

export const feito = (passoDoEvento: number | undefined, k: number): boolean =>
  passoDoEvento !== undefined && passoDoEvento <= k;
