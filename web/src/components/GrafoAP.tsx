// GrafoAP.tsx: desenho do AP sendo construído, em SVG feito à mão (gerado
// com auxílio do Claude). A geometria vem de lib/layout.ts, calculada uma vez
// sobre o AP completo; aqui só se decide o que aparece até o passo atual.
//
// Distinções por FORMA, não só por cor:
//   movimento ε (produção) → laço de cima, tracejado
//   leitura de terminal    → laço de baixo, contínuo
//   transição nova         → laço grosso, rótulo sublinhado e etiqueta "novo"
import { useId, useMemo } from "react";
import type { Exemplo } from "../types";
import { desenharAP, RAIO, xEntrada } from "../lib/layout";
import { transicaoDoPasso } from "../lib/passos";
import { fmtConj, fmtDelta } from "../lib/texto";
import { Legend } from "./Legend";

interface Props { ex: Exemplo; k: number }

const ALTURA_MAX = 520; // px

export function GrafoAP({ ex, k }: Props) {
  const id = useId().replace(/:/g, "");
  const desenho = useMemo(() => desenharAP(ex.ap), [ex]);
  const p = ex.passos[k];
  const nova = transicaoDoPasso(p);
  // a transição de índice i é criada no passo i + 1 (o passo 0 é o início)
  const existe = (indice: number) => indice + 1 <= k;
  const visiveis = ex.ap.transicoes.filter((_, i) => existe(i));
  const { x, y, largura, altura } = desenho.viewBox;
  const escala = Math.max(0.75, Math.min(1.4, ALTURA_MAX / altura));
  const q = ex.ap.inicial;
  const entrada = xEntrada();

  const descricao = `Autômato de pilha com um estado, ${q}, e a pilha começando com ${ex.ap.pilha_inicial}. ` +
    (visiveis.length
      ? `Transições até agora: ${visiveis.map(fmtDelta).join("; ")}.`
      : "Ainda sem transições.") +
    (nova !== null ? ` Criada neste passo: ${fmtDelta(ex.ap.transicoes[nova])}.` : "");

  return (
    <section className="cartao cartao-grafo" aria-labelledby="titulo-ap">
      <header className="cartao-topo">
        <h2 id="titulo-ap">AP <span className="titulo-nota">sendo construído</span></h2>
        <span className="info">
          {p.tipo === "fim"
            ? `${visiveis.length} transições · completo`
            : `${visiveis.length} de ${ex.ap.transicoes.length} transições`}
        </span>
        <Legend rotulo="Legenda do AP" itens={["entrada", "producao", "terminal", "nova"]} />
      </header>
      <div className="grafo-caixa">
        <svg
          className="grafo"
          viewBox={`${x} ${y} ${largura} ${altura}`}
          role="img"
          aria-labelledby={`${id}-t ${id}-d`}
          // até 1,4× o tamanho natural, sem passar de ALTURA_MAX de altura
          // (o AP é alto e estreito); nunca abaixo de 75%, para os rótulos
          // (18 unidades) não ficarem abaixo de 13px
          style={{ maxWidth: `${Math.round(largura * escala)}px`, minWidth: `${Math.round(largura * 0.75)}px` }}
        >
          <title id={`${id}-t`}>AP sendo construído</title>
          <desc id={`${id}-d`}>{descricao}</desc>
          <defs>
            {(["neutra", "nova", "eps", "entrada"] as const).map((tipo) => (
              <marker key={tipo} id={`${id}-seta-${tipo}`} viewBox="0 0 10 10" refX="9" refY="5"
                markerWidth="14" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" className={`seta seta-${tipo}`} />
              </marker>
            ))}
          </defs>

          {desenho.lacos.map((l) => {
            const rotulos = l.rotulos.filter((r) => existe(r.indice));
            if (!rotulos.length) return null;
            const eps = l.lado === "cima";
            const temNova = rotulos.some((r) => r.indice === nova);
            // só anima o traço quando o laço inteiro acabou de surgir
            const desenhando = temNova && rotulos.length === 1;
            const seta = eps ? "eps" : temNova ? "nova" : "neutra";
            return (
              <g key={l.lado} className={`aresta ${eps ? "eps" : ""} ${temNova ? "nova" : ""} ${desenhando ? "desenhando" : ""}`}>
                <path className="linha" d={l.d} pathLength={desenhando ? 1 : undefined}
                  markerEnd={`url(#${id}-seta-${seta})`} />
                {rotulos.map((r) => (
                  <text key={r.indice} x={r.x} y={r.y}
                    className={`rotulo-aresta ${r.indice === nova ? "rotulo-novo" : ""}`}>
                    {r.texto}
                  </text>
                ))}
              </g>
            );
          })}

          <path className="entrada" d={`M${entrada.de},0 L${entrada.ate},0`} markerEnd={`url(#${id}-seta-entrada)`} />
          <text className="sub-no" x={(entrada.de + entrada.ate) / 2} y={-16}>pilha: {ex.ap.pilha_inicial}</text>

          <g className="no">
            <title>{`${q}: único estado; aceita por pilha vazia, sem estados finais`}</title>
            <circle className="corpo" cx={0} cy={0} r={RAIO} />
            <text className="rotulo-no" x={0} y={0}>{q}</text>
          </g>
        </svg>
      </div>
      <p className="nota-grafo">
        Aceitação por <b>pilha vazia</b>. Alfabeto da entrada <span className="mono">{fmtConj(ex.ap.alfabeto)}</span>;
        alfabeto da pilha <span className="mono">{fmtConj(ex.ap.alfabeto_pilha)}</span>.
        Rótulo <span className="mono">entrada, topo / empilha</span>: o topo fica à esquerda do que é empilhado.
      </p>
    </section>
  );
}
