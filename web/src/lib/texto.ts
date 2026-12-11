// texto.ts: formatação de conjuntos e transições (gerado com auxílio do Claude).
import type { TransicaoAP } from "../types";

/** {a, b} ou ∅ */
export const fmtConj = (c: readonly string[]): string => (c.length ? `{${c.join(", ")}}` : "∅");

/** "ε, S / aSb": como a transição aparece no grafo */
export const rotuloTransicao = (t: TransicaoAP): string => `${t.entrada}, ${t.topo} / ${t.empilha}`;

/** "δ(q, ε, S) = (q, aSb)" */
export const fmtDelta = (t: TransicaoAP): string =>
  `δ(${t.estado}, ${t.entrada}, ${t.topo}) = (${t.destino}, ${t.empilha})`;

/** cadeia como o usuário lê: a vazia aparece como ε */
export const fmtCadeia = (w: string): string => (w === "" ? "ε" : w);
