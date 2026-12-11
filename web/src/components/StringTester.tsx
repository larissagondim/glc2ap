// StringTester.tsx: testar uma cadeia no AP (gerado com auxílio do Claude).
// Nada é simulado aqui: o resultado e o caminho de aceitação (a sequência de
// configurações estado/posição/pilha) foram calculados pelo Python, com a
// mesma busca de AP.aceita, e só são consultados.
import { useState, type FormEvent } from "react";
import type { Configuracao, Exemplo } from "../types";
import { fmtCadeia, fmtConj, fmtDelta } from "../lib/texto";
import { Icone } from "./Atomos";

function Veredito({ aceita }: { aceita: boolean }) {
  return (
    <span className={`veredito ${aceita ? "aceita" : "rejeita"}`}>
      <Icone nome={aceita ? "certo" : "errado"} />
      {aceita ? "aceita" : "rejeita"}
    </span>
  );
}

function Pilha({ pilha }: { pilha: string }) {
  if (!pilha) return <span className="pilha-vazia">vazia</span>;
  return (
    <span className="pilha" aria-label={`pilha ${[...pilha].join(" ")}, topo ${pilha[0]}`}>
      {[...pilha].map((s, i) => (
        <span key={i} className={`celula-pilha mono ${i === 0 ? "topo" : ""}`} aria-hidden="true">{s}</span>
      ))}
    </span>
  );
}

function Entrada({ w, posicao }: { w: string; posicao: number }) {
  const lido = w.slice(0, posicao);
  const resto = w.slice(posicao);
  return (
    <span className="mono entrada-cadeia">
      <span className="lido">{lido}</span>
      <span className="cursor" aria-hidden="true">▸</span>
      <span className="resto">{resto || "ε"}</span>
      <span className="visualmente-oculto">: lido “{fmtCadeia(lido)}”, falta “{fmtCadeia(resto)}”</span>
    </span>
  );
}

function Caminho({ ex, w, caminho }: { ex: Exemplo; w: string; caminho: Configuracao[] }) {
  const origens = ex.passos.flatMap((p) => (p.tipo === "transicao" ? [p.origem_texto.replace("->", "→")] : []));
  return (
    <div className="tabela-rolagem" tabIndex={0} role="region" aria-label="Caminho de aceitação (rolável)">
      <table className="tabela-caminho">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Transição usada</th>
            <th scope="col">Entrada</th>
            <th scope="col">Pilha <span className="titulo-nota">(topo à esquerda)</span></th>
          </tr>
        </thead>
        <tbody>
          {caminho.map((c, i) => (
            <tr key={i} className={i === caminho.length - 1 ? "linha-nova" : undefined}>
              <th scope="row" className="mono">{i}</th>
              <td>
                {c.transicao === null
                  ? <span className="texto-suave">início</span>
                  : <><span className="mono">{fmtDelta(ex.ap.transicoes[c.transicao])}</span>
                    <span className="sub">{origens[c.transicao]}</span></>}
              </td>
              <td><Entrada w={w} posicao={c.posicao} /></td>
              <td><Pilha pilha={c.pilha} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type Resultado =
  | { tipo: "aceita"; w: string; caminho: Configuracao[] }
  | { tipo: "rejeita"; w: string }
  | { tipo: "longa"; w: string };

export function StringTester({ ex }: { ex: Exemplo }) {
  const [entrada, setEntrada] = useState("");
  const [erro, setErro] = useState("");
  const [res, setRes] = useState<Resultado | null>(null);
  const sim = ex.simulacao;

  function testar(texto: string) {
    const limpo = texto.replace(/\s+/g, "");
    const w = limpo === "ε" ? "" : limpo;
    const invalidos = [...new Set([...w].filter((s) => !ex.glc.terminais.includes(s)))];
    if (invalidos.length) {
      setErro(`Símbolo fora do alfabeto: ${invalidos.join(", ")}. Use só ${fmtConj(ex.glc.terminais)}.`);
      setRes(null);
      return;
    }
    setErro("");
    if (!(w in sim.aceita)) setRes({ tipo: "longa", w });
    else if (sim.aceita[w]) setRes({ tipo: "aceita", w, caminho: sim.caminhos[w] });
    else setRes({ tipo: "rejeita", w });
  }

  function aoEnviar(e: FormEvent) {
    e.preventDefault();
    testar(entrada);
  }

  return (
    <section className="testar" id="testar" aria-labelledby="titulo-testar">
      <h2 id="titulo-testar">Testar uma cadeia</h2>
      <p className="testar-ajuda" id="ajuda-cadeia">
        Alfabeto <span className="mono">{fmtConj(ex.glc.terminais)}</span>. O Python já simulou o AP em todas as cadeias de
        até {sim.tamanho_max} símbolos; para as aceitas, guardou o caminho mais curto até a pilha vazia.
      </p>
      <form className="form-cadeia" onSubmit={aoEnviar} autoComplete="off">
        <label htmlFor="cadeia" className="visualmente-oculto">Cadeia a testar</label>
        <input id="cadeia" type="text" spellCheck={false} value={entrada} onChange={(e) => setEntrada(e.target.value)}
          aria-describedby="ajuda-cadeia erro-cadeia" placeholder="vazio = cadeia vazia ε" />
        <button type="submit" className="botao-texto">Simular</button>
      </form>
      {sim.sugestoes.length > 0 && (
        <div className="sugestoes">
          <span className="texto-suave">Experimente:</span>
          {sim.sugestoes.map((w) => (
            <button key={w} type="button" className="botao-sugestao mono"
              onClick={() => { setEntrada(w); testar(w); }}>
              {fmtCadeia(w)}
            </button>
          ))}
        </div>
      )}
      <p id="erro-cadeia" className="erro" role="alert">{erro}</p>

      <div aria-live="polite">
        {res && (
          <div className="simulacao">
            <h3>
              <span className="mono">{res.w === "" ? "ε (cadeia vazia)" : res.w}</span>
              {res.tipo !== "longa" && <Veredito aceita={res.tipo === "aceita"} />}
            </h3>
            {res.tipo === "aceita" && (
              <>
                <Caminho ex={ex} w={res.w} caminho={res.caminho} />
                <p className="nota-simulacao">
                  Cada linha é uma configuração do AP. Os movimentos ε trocam o não-terminal do topo; as leituras consomem um
                  símbolo da entrada e o desempilham. A última linha tem a entrada toda lida e a pilha vazia: a cadeia é aceita.
                </p>
              </>
            )}
            {res.tipo === "rejeita" && (
              <p className="nota-simulacao">
                Nenhum caminho do AP lê a cadeia toda e termina com a pilha vazia. O Python conferiu que a gramática também
                não gera essa cadeia.
              </p>
            )}
            {res.tipo === "longa" && (
              <p className="nota-simulacao">
                O Python pré-calculou só as cadeias de até {sim.tamanho_max} símbolos. Use uma cadeia menor, ou rode{" "}
                <code className="mono">python main.py exemplos/{ex.nome}.json -c {res.w}</code>.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
