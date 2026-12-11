// Gramatica.tsx: a GLC original, com a produção (ou o terminal) do passo
// atual destacada (gerado com auxílio do Claude). Mesmos papéis da tabela:
// "atual" para o que está sendo convertido; o que já virou transição ganha
// um ✓, e o que ainda falta fica em cinza. Não depende só de cor: o atual tem
// moldura e etiqueta, o já convertido tem ✓.
import type { Exemplo } from "../types";
import { feito, producaoDoPasso, terminalDoPasso, type Indices } from "../lib/passos";
import { Marca } from "./Atomos";

interface Props { ex: Exemplo; ind: Indices; k: number }

type Situacao = "atual" | "feito" | "falta";

function Item({ texto, situacao }: { texto: string; situacao: Situacao }) {
  return (
    <span className={`item-glc item-${situacao}`} aria-current={situacao === "atual" ? "step" : undefined}>
      <span className="mono">{texto}</span>
      {situacao === "feito" && <span className="check" aria-hidden="true">✓</span>}
      <span className="visualmente-oculto">
        {situacao === "atual" ? " (sendo convertida agora)" : situacao === "feito" ? " (já convertida)" : " (ainda não convertida)"}
      </span>
    </span>
  );
}

export function Gramatica({ ex, ind, k }: Props) {
  const p = ex.passos[k];
  const prodAtual = producaoDoPasso(p);
  const termAtual = terminalDoPasso(p);
  const situacaoProd = (i: number): Situacao =>
    i === prodAtual ? "atual" : feito(ind.producaoEm[i], k) ? "feito" : "falta";
  const situacaoTerm = (a: string): Situacao =>
    a === termAtual ? "atual" : feito(ind.terminalEm[a], k) ? "feito" : "falta";
  const comIndice = ex.glc.producoes.map((pr, i) => ({ ...pr, i }));

  return (
    <section className="cartao" aria-labelledby="titulo-glc">
      <header className="cartao-topo">
        <h2 id="titulo-glc">GLC <span className="titulo-nota">original</span></h2>
        <span className="info">
          {ex.glc.producoes.length} produções · inicial <span className="mono">{ex.glc.inicial}</span>
        </span>
      </header>
      <dl className="gramatica">
        {ex.glc.nao_terminais.map((A) => (
          <div className="linha-glc" key={A}>
            <dt className="mono">{A} →</dt>
            <dd>
              {comIndice.filter((pr) => pr.esquerda === A).map((pr, j) => (
                <span key={pr.i} className="alternativa">
                  {j > 0 && <span className="barra" aria-hidden="true">|</span>}
                  <Item texto={pr.direita} situacao={situacaoProd(pr.i)} />
                  {pr.i === prodAtual && <Marca tipo="atual" />}
                </span>
              ))}
            </dd>
          </div>
        ))}
        <div className="linha-glc linha-terminais">
          <dt>Terminais</dt>
          <dd>
            {ex.glc.terminais.map((a) => (
              <span key={a} className="alternativa">
                <Item texto={a} situacao={situacaoTerm(a)} />
                {a === termAtual && <Marca tipo="atual" />}
              </span>
            ))}
          </dd>
        </div>
      </dl>
    </section>
  );
}
