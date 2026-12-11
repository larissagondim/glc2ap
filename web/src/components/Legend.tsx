// Legend.tsx: legenda de um grafo num popover "?" (gerado com auxílio do
// Claude). Fica junto do grafo em vez de ocupar uma faixa da página.
import { useEffect, useId, useRef, useState } from "react";
import { Icone } from "./Atomos";

export type ItemLegenda = "nova" | "producao" | "terminal" | "entrada";

const ITENS: Record<ItemLegenda, { texto: string; amostra: JSX.Element }> = {
  nova: {
    texto: "Transição criada neste passo: laço grosso, rótulo em negrito e sublinhado",
    amostra: <path d="M4 12h32" className="leg-nova" />,
  },
  producao: {
    texto: "Movimento ε, vindo de uma produção: laço de cima, tracejado",
    amostra: <path d="M4 12h32" className="leg-eps" />,
  },
  terminal: {
    texto: "Leitura de um terminal: laço de baixo, contínuo",
    amostra: <path d="M4 12h32" className="leg-base" />,
  },
  entrada: {
    texto: "Seta de entrada: estado inicial, com o símbolo que começa na pilha",
    amostra: <><path d="M2 12h20" className="leg-base" /><circle cx="30" cy="12" r="7" className="leg-base" /></>,
  },
};

export function Legend({ rotulo, itens }: { rotulo: string; itens: ItemLegenda[] }) {
  const [aberta, setAberta] = useState(false);
  const id = useId();
  const caixa = useRef<HTMLDivElement>(null);

  // fecha com Esc ou clique fora
  useEffect(() => {
    if (!aberta) return undefined;
    const aoTeclar = (e: KeyboardEvent) => { if (e.key === "Escape") setAberta(false); };
    const aoClicar = (e: MouseEvent) => {
      if (caixa.current && !caixa.current.contains(e.target as Node)) setAberta(false);
    };
    document.addEventListener("keydown", aoTeclar);
    document.addEventListener("mousedown", aoClicar);
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.removeEventListener("mousedown", aoClicar);
    };
  }, [aberta]);

  return (
    <div className="legenda" ref={caixa}>
      <button
        type="button"
        className="botao-icone botao-ajuda"
        aria-label={rotulo}
        aria-expanded={aberta}
        aria-controls={id}
        onClick={() => setAberta((v) => !v)}
      >
        <Icone nome="ajuda" />
      </button>
      {aberta && (
        <ul className="legenda-painel" id={id}>
          {itens.map((item) => (
            <li key={item}>
              <svg viewBox="0 0 40 24" aria-hidden="true">{ITENS[item].amostra}</svg>
              {ITENS[item].texto}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
