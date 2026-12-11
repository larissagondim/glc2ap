// TabelaTransicoes.tsx: as transições do AP já criadas, com a origem de
// cada uma (gerado com auxílio do Claude). É a mesma tabela que o
// `python main.py` imprime; a linha criada neste passo usa o papel
// "resultado" e a etiqueta "novo".
import type { Exemplo } from "../types";
import { transicaoDoPasso, transicoesAte } from "../lib/passos";
import { fmtDelta } from "../lib/texto";
import { Marca } from "./Atomos";

interface Props { ex: Exemplo; k: number }

export function TabelaTransicoes({ ex, k }: Props) {
  const p = ex.passos[k];
  const nova = transicaoDoPasso(p);
  const linhas = transicoesAte(ex.passos, k);
  const origens = ex.passos.flatMap((x) => (x.tipo === "transicao" ? [x.origem_texto] : []));
  const faltam = ex.ap.transicoes.length - linhas.length;

  return (
    <section className="cartao cartao-tabela" aria-labelledby="titulo-tabela">
      <header className="cartao-topo">
        <h2 id="titulo-tabela">Transições</h2>
        <span className="info">
          {faltam === 0 ? "Todas criadas" : `${faltam} ainda por criar`}
        </span>
      </header>
      <div className="tabela-rolagem" tabIndex={0} role="region" aria-label="Tabela de transições (rolável)">
        <table>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Transição</th>
              <th scope="col">Vem de</th>
            </tr>
          </thead>
          <tbody>
            {linhas.length === 0 && (
              <tr><td colSpan={3} className="texto-suave">Nenhuma transição ainda.</td></tr>
            )}
            {linhas.map((t, i) => (
              <tr key={i} className={i === nova ? "linha-nova" : undefined} aria-current={i === nova ? "step" : undefined}>
                <th scope="row" className="mono">{i + 1}</th>
                <td className="mono">{fmtDelta(t)}</td>
                <td>
                  {origens[i].replace("->", "→")}
                  {i === nova && <> <Marca tipo="novo" /></>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
