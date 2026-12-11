// types.ts: tipos dos dados exportados por gerar_passos.py (gerado com
// auxílio do Claude). O formato é definido pelo Python; aqui só se descreve.

export type Simbolo = string;

export interface Producao {
  esquerda: Simbolo;
  /** lado direito como texto ("aSb"); "ε" para a produção vazia */
  direita: string;
}

export interface GLC {
  inicial: Simbolo;
  /** inicial primeiro, depois na ordem em que aparecem */
  nao_terminais: Simbolo[];
  terminais: Simbolo[];
  /** na ordem em que converter() as percorre */
  producoes: Producao[];
}

/** δ(estado, entrada, topo) = (destino, empilha); ε aparece como "ε" */
export interface TransicaoAP {
  estado: string;
  entrada: string;
  topo: Simbolo;
  destino: string;
  empilha: string;
}

export interface AP {
  estados: string[];
  alfabeto: Simbolo[];
  alfabeto_pilha: Simbolo[];
  inicial: string;
  pilha_inicial: Simbolo;
  aceitacao: string;
  transicoes: TransicaoAP[];
}

export interface PassoInicio {
  tipo: "inicio";
  estado: string;
  pilha_inicial: Simbolo;
}

export type OrigemTransicao =
  | { tipo: "producao"; producao: number; esquerda: Simbolo; direita: string }
  | { tipo: "terminal"; simbolo: Simbolo };

export interface PassoTransicao {
  tipo: "transicao";
  /** posição da transição em ap.transicoes */
  indice: number;
  transicao: TransicaoAP;
  /** como o Python escreve a transição: "δ(q, ε, S) -> (q, aSb)" */
  texto: string;
  /** como o Python escreve a origem: "produção S -> aSb" */
  origem_texto: string;
  origem: OrigemTransicao;
}

export interface PassoFim {
  tipo: "fim";
  n_producoes: number;
  n_terminais: number;
  n_transicoes: number;
}

export type Passo = PassoInicio | PassoTransicao | PassoFim;

/** configuração do AP; `transicao` é a usada para chegar nela (null na primeira) */
export interface Configuracao {
  estado: string;
  posicao: number;
  pilha: string;
  transicao: number | null;
}

export interface Simulacao {
  tamanho_max: number;
  aceita: Record<string, boolean>;
  /** só para as cadeias aceitas: o caminho mais curto até a pilha vazia */
  caminhos: Record<string, Configuracao[]>;
  sugestoes: string[];
}

export interface Verificacao {
  tamanho_max: number;
  total: number;
  divergencias: string[];
}

export interface Exemplo {
  nome: string;
  descricao: string;
  glc: GLC;
  ap: AP;
  passos: Passo[];
  simulacao: Simulacao;
  verificacao: Verificacao;
}
