// StepExplanation.tsx: explicação do passo atual (gerado com auxílio do
// Claude; o grupo deve revisar os textos). Os textos são montados a partir
// dos dados do passo exportados pelo Python, nunca escritos à mão por
// exemplo, e descrevem a construção do README: produção A → α vira
// δ(q, ε, A) = (q, α); terminal a vira δ(q, a, a) = (q, ε).
import type { ReactNode } from "react";
import type { Exemplo, PassoFim, PassoInicio, PassoTransicao } from "../types";
import { fmtConj } from "../lib/texto";
import { Delta, juntar, Marca, Prod, Simb } from "./Atomos";

interface Conteudo {
  titulo: ReactNode;
  /** frase curta anunciada pelo leitor de tela */
  resumo: string;
  blocos: { titulo: string; corpo: ReactNode }[];
  extraTopo?: ReactNode;
}

const Mudancas = ({ itens }: { itens: [("add" | "nota"), ReactNode][] }) => (
  <ul className="mudancas">
    {itens.map(([tipo, texto], i) => <li key={i} className={tipo}><span>{texto}</span></li>)}
  </ul>
);

const Derivacao = ({ etapas }: { etapas: [string, ReactNode][] }) => (
  <ol className="derivacao">
    {etapas.map(([nome, conta]) => (
      <li key={nome}><span className="nome-etapa">{nome}</span><span className="conta">{conta}</span></li>
    ))}
  </ol>
);

function explicarInicio(p: PassoInicio, ex: Exemplo): Conteudo {
  const S = <Simb s={p.pilha_inicial} />;
  return {
    titulo: "O AP começa com um estado só",
    resumo: `O AP tem um único estado, ${p.estado}, e a pilha começa com ${p.pilha_inicial}.`,
    blocos: [
      {
        titulo: "O que está acontecendo?",
        corpo: <p>O AP tem um único estado, <Simb s={p.estado} />, e a pilha começa com o símbolo inicial da gramática, {S}. Ainda não há transições.</p>,
      },
      {
        titulo: "Por quê?",
        corpo: <>
          <p>Quem guarda o andamento da derivação é a <b>pilha</b>, não os estados. Ela contém o que ainda falta gerar: no começo, a derivação inteira a partir de {S}.</p>
          <p>A cadeia é aceita se o AP consegue lê-la toda e terminar com a pilha vazia.</p>
        </>,
      },
      {
        titulo: "O que vem a seguir?",
        corpo: <p>
          Uma transição para cada produção ({ex.glc.producoes.length}) e uma para cada terminal
          ({juntar(ex.glc.terminais.map((a) => <Simb key={a} s={a} />))}), nessa ordem.
        </p>,
      },
    ],
  };
}

function explicarTransicao(p: PassoTransicao): Conteudo {
  const t = p.transicao;
  const nova = <><Delta t={t} nova /> <Marca tipo="novo" /></>;
  if (p.origem.tipo === "producao") {
    const { esquerda: A, direita: alfa } = p.origem;
    const vazia = alfa === "ε";
    return {
      titulo: <>Produção <Prod esquerda={A} direita={alfa} /></>,
      resumo: `Produção ${A} → ${alfa} vira ${p.texto.replace("->", "=")}.`,
      blocos: [
        {
          titulo: "O que está acontecendo?",
          corpo: <p>A produção <Prod esquerda={A} direita={alfa} /> vira um movimento ε: sem ler a entrada, se {<Simb s={A} />} estiver no topo da pilha, o AP {vazia ? <>só o desempilha</> : <>o troca por <Simb s={alfa} /></>}.</p>,
        },
        {
          titulo: "Por quê?",
          corpo: vazia
            ? <p>Como o lado direito é ε, aplicar a produção é apagar <Simb s={A} />: ele não gera nada.</p>
            : <p>É um passo da derivação mais à esquerda: o não-terminal do topo é substituído pelo lado direito. Empilhar <Simb s={alfa} /> deixa <Simb s={alfa[0]} /> no topo, o primeiro símbolo a ser tratado.</p>,
        },
        {
          titulo: "Regra",
          corpo: <Derivacao etapas={[
            ["produção", <Prod esquerda={A} direita={alfa} />],
            ["transição", nova],
          ]} />,
        },
        {
          titulo: "O que mudou?",
          corpo: <Mudancas itens={[["add", <>Nova transição no laço de cima, dos movimentos ε: <Delta t={t} /></>]]} />,
        },
      ],
    };
  }

  const a = p.origem.simbolo;
  return {
    titulo: <>Terminal <Simb s={a} /></>,
    resumo: `Terminal ${a} vira ${p.texto.replace("->", "=")}.`,
    blocos: [
      {
        titulo: "O que está acontecendo?",
        corpo: <p>O terminal <Simb s={a} /> vira uma leitura: se <Simb s={a} /> estiver no topo da pilha e for o próximo símbolo da entrada, o AP lê <Simb s={a} /> e o desempilha.</p>,
      },
      {
        titulo: "Por quê?",
        corpo: <p>Quando a derivação põe um terminal no topo, ele precisa bater com a entrada. Se bater, a parte já gerada confere e o AP segue; se não, esse caminho morre.</p>,
      },
      {
        titulo: "Regra",
        corpo: <Derivacao etapas={[
          ["terminal", <Simb s={a} />],
          ["transição", nova],
        ]} />,
      },
      {
        titulo: "O que mudou?",
        corpo: <Mudancas itens={[["add", <>Nova transição no laço de baixo, que lê <Simb s={a} />: <Delta t={t} /></>]]} />,
      },
    ],
  };
}

function explicarFim(p: PassoFim, ex: Exemplo): Conteudo {
  const v = ex.verificacao;
  return {
    titulo: "Construção concluída",
    resumo: `Construção concluída: ${p.n_producoes} produções e ${p.n_terminais} terminais viraram ${p.n_transicoes} transições.`,
    extraTopo: (
      <div className="resumo-numeros">
        <div className="numero">{p.n_producoes}<small>produções</small></div>
        <div className="numero numero-seta" aria-hidden="true">+</div>
        <div className="numero">{p.n_terminais}<small>terminais</small></div>
        <div className="numero numero-seta" aria-hidden="true">→</div>
        <div className="numero">{p.n_transicoes}<small>transições no AP</small></div>
      </div>
    ),
    blocos: [
      {
        titulo: "O que aconteceu?",
        corpo: <p>
          Cada produção virou um movimento ε e cada terminal de <span className="mono">{fmtConj(ex.glc.terminais)}</span> virou
          uma leitura. O AP continua com um único estado e aceita por pilha vazia.
        </p>,
      },
      {
        titulo: "Como o AP decide?",
        corpo: <p>
          Ele é não-determinístico: quando há mais de uma produção para o não-terminal do topo, pode seguir qualquer uma.
          A cadeia é aceita se <b>algum</b> caminho lê a entrada toda e esvazia a pilha. Esse caminho reproduz uma derivação
          mais à esquerda da gramática.
        </p>,
      },
      {
        titulo: "Os dois são equivalentes?",
        corpo: <>
          <p>O Python comparou o AP com a gramática em {v.total} cadeias de tamanho até {v.tamanho_max}: {v.divergencias.length === 0 ? "todas tiveram o mesmo resultado." : `${v.divergencias.length} deram resultados diferentes.`}</p>
          <p><a href="#testar">Teste uma cadeia e veja a pilha</a></p>
        </>,
      },
    ],
  };
}

interface Props {
  ex: Exemplo;
  /** índice e total vêm do player: a única fonte desses números */
  indice: number;
  total: number;
}

export function StepExplanation({ ex, indice, total }: Props) {
  const p = ex.passos[indice];
  const c = p.tipo === "inicio" ? explicarInicio(p, ex) : p.tipo === "transicao" ? explicarTransicao(p) : explicarFim(p, ex);

  return (
    <section className="cartao cartao-explicacao" id="explicacao" aria-labelledby="titulo-passo">
      {/* anúncio curto: ler o painel inteiro a cada passo cansaria */}
      <p className="visualmente-oculto" aria-live="polite" aria-atomic="true">
        Passo {indice + 1} de {total}. {c.resumo}
      </p>
      <header className="explicacao-topo">
        <p className="passo-num">Passo {indice + 1} de {total}</p>
        <h2 id="titulo-passo" className="passo-titulo">{c.titulo}</h2>
      </header>
      {c.extraTopo}
      {c.blocos.map((b) => (
        <div className="bloco" key={b.titulo}>
          <h3>{b.titulo}</h3>
          {b.corpo}
        </div>
      ))}
    </section>
  );
}
