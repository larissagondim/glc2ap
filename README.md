# glc2ap

Conversor de Gramáticas Livres de Contexto (GLC) em Autômatos de Pilha (AP).

## O que o projeto faz

Dada uma GLC descrita em JSON ou em texto, o programa:

1. constrói um AP equivalente, que aceita por **pilha vazia**;
2. mostra cada transição do AP junto com a produção ou o terminal de onde ela
   veio;
3. grava o AP em JSON e um desenho dele (DOT/SVG);
4. verifica a equivalência: compara o que o AP aceita com o que a gramática
   gera, em todas as cadeias até um tamanho máximo.

## Como funciona

Dada a GLC G = (V, T, P, S), o AP tem um único estado `q` e a pilha começa
com `S`:

- **Produções:** para cada `A → α` em P, `δ(q, ε, A) = (q, α)`. Sem ler a
  entrada, troca o não-terminal do topo pelo lado direito da produção. Se `α`
  for ε, só desempilha `A`.
- **Terminais:** para cada `a` em T, `δ(q, a, a) = (q, ε)`. Lê `a` da entrada
  e desempilha o mesmo `a`.
- **Aceitação:** a cadeia é aceita se o AP consegue lê-la toda e terminar com a
  pilha vazia.

### Diferença para a construção do Sipser

O Sipser (Seção 2.2, Lema 2.21) usa três estados principais (q_start, q_loop
e q_accept), coloca `$` no fundo da pilha e aceita por **estado final**: o AP
empilha `$S`, simula a derivação em q_loop e, quando vê `$` no topo, vai para
q_accept. Aqui usamos a variante do Hopcroft/Ullman, com um estado só e
aceitação por **pilha vazia**. As transições de produção e de terminal são as
mesmas nas duas; só muda como o fim da derivação é detectado. Os dois modos de
aceitação reconhecem as mesmas linguagens, e dá para converter um no outro
(empilhar `$` no início e trocar "pilha vazia" por "ver `$` e ir para
q_accept").

A pilha é representada como string, com o topo na primeira posição: empilhar
`aSb` deixa `a` no topo. Assim, o AP reproduz uma derivação mais à esquerda da
gramática.

### Simulação

O AP é não-determinístico, então a simulação faz uma busca em largura nas
configurações (estado, posição na cadeia, pilha). Duas podas evitam que a
busca rode para sempre:

- **Custo mínimo:** cada símbolo da pilha precisa de um número mínimo de
  símbolos da entrada para sair dela. No caso de um não-terminal, é o tamanho
  da menor cadeia que ele gera. Se a soma desses custos passar do que falta
  ler, o caminho é descartado. Essa poda é exata: nunca descarta um caminho que
  aceitaria. Ela também resolve a recursão à esquerda, como em `E → E+T`.
- **Tamanho da pilha:** a pilha não pode ter mais símbolos do que o que falta
  ler mais uma folga. Sem isso, gramáticas como `S → SS | ε` empilham `S` para
  sempre. Esse limite é prático, não um resultado teórico. Mesmo assim, não deu
  nenhuma divergência nos exemplos nem em mais de mil gramáticas aleatórias.

Algumas gramáticas com vários não-terminais que geram ε em ciclo, como
`S → SB` com `B → ε`, deixam a simulação lenta (alguns segundos para cadeias
de tamanho 6).

## Formato de entrada

### JSON

```json
{
  "descricao": "aⁿbⁿ",
  "inicial": "S",
  "producoes": {
    "S": ["aSb", "ε"]
  }
}
```

### Texto

Uma produção por linha, com alternativas separadas por `|`:

```
S -> aSb | ε
```

### Regras dos dois formatos

- Cada símbolo tem **um caractere**. Espaços dentro de uma alternativa são
  ignorados (`a S b` é o mesmo que `aSb`).
- Os **não-terminais** são os símbolos que aparecem do lado esquerdo de alguma
  produção. Todo o resto é terminal.
- ε pode ser escrito como `ε`, `e` ou deixado vazio. Por isso, `e` não pode
  ser usado como terminal: dentro de uma alternativa, `ε` e `e` são
  descartados (`aeb` é lido como `ab`, já que aεb = ab).
- No JSON, `"inicial"` é opcional. Sem ele, e no formato de texto, o símbolo
  inicial é o primeiro não-terminal listado.
- Um mesmo não-terminal pode aparecer em várias linhas: as alternativas são
  somadas.

### Exemplos incluídos

| Arquivo               | Linguagem                 | O que mostra                                  |
|-----------------------|---------------------------|-----------------------------------------------|
| `exemplos/glc1.json`  | aⁿbⁿ                      | produção ε                                    |
| `exemplos/glc1.txt`   | aⁿbⁿ                      | o mesmo exemplo no formato de texto           |
| `exemplos/glc2.json`  | parênteses balanceados    | `S → SS` faz a pilha crescer                  |
| `exemplos/glc3.json`  | expressões com `+` e `*`  | recursão à esquerda e vários não-terminais    |
| `exemplos/glc4.json`  | palíndromos sobre {a, b}  | escolha não-determinística do meio da cadeia  |

## Estrutura

| Arquivo            | Função                                                     |
|--------------------|------------------------------------------------------------|
| `parser.py`        | leitura da gramática em texto                              |
| `glc.py`           | classe GLC e geração das cadeias curtas da linguagem       |
| `ap.py`            | classe AP e simulação                                      |
| `conversor.py`     | construção do AP a partir da GLC                           |
| `visualizacao.py`  | desenho do AP (DOT/SVG)                                    |
| `main.py`          | interface de linha de comando                              |
| `gerar_passos.py`  | exporta GLC, AP, passos e simulações para `web/dados/`     |
| `exemplos/`        | gramáticas de entrada                                      |
| `tests/`           | testes do parser e de equivalência entre GLC e AP          |
| `web/`             | interface web passo a passo (React + Vite + TypeScript)    |

### Interface web

A interface mostra a construção passo a passo: a gramática com a produção
atual destacada, o AP ganhando uma transição por passo, a explicação de cada
passo e a tabela de transições com a origem de cada uma. No fim da página,
um campo testa uma cadeia e mostra a pilha evoluindo até ficar vazia.

O front-end **não reimplementa o algoritmo**: tudo vem dos JSONs que o
`gerar_passos.py` grava em `web/dados/`, um por exemplo:

- `glc`: símbolo inicial, não-terminais, terminais e produções;
- `ap`: o AP no mesmo formato de `main.py` (`saida/*_ap.json`);
- `passos`: o AP vazio, depois uma transição por passo, na ordem da tabela de
  `conversor.converter`, com a produção ou o terminal de onde veio, e um
  resumo no fim;
- `simulacao`: para cada cadeia até um tamanho máximo, se o AP aceita e, se
  aceita, o caminho mais curto (configurações estado/posição/pilha). O
  caminho é calculado com a mesma busca de `AP.aceita` e conferido com ela e
  com `GLC.linguagem`.

## Uso

Requisitos: Python 3. O Graphviz é opcional (sem ele, só o arquivo `.dot` é
gerado).

```bash
python main.py exemplos/glc1.json
```

Imprime a gramática e o AP, grava o AP em JSON e o desenho em `saida/` e testa
a equivalência com todas as cadeias até o tamanho 6. Opções:

| Opção            | Efeito                                          |
|------------------|-------------------------------------------------|
| `-o PASTA`       | pasta de saída (padrão: `saida`)                |
| `-n N`           | tamanho máximo das cadeias testadas (padrão: 6) |
| `-c CADEIA`      | testa uma cadeia específica (pode repetir)      |

Para testar a cadeia vazia, use `-c ""`.

### Interface web

Requisitos: Node.js 18 ou mais novo.

```bash
python gerar_passos.py
cd web
npm install
npm run dev
```

O `gerar_passos.py` regrava `web/dados/` a partir de `exemplos/*.json`; rode-o
de novo depois de mudar um exemplo (ou use `npm run dados` dentro de `web/`).
O `npm run dev` mostra o endereço local da interface. Para gerar uma versão
estática em `web/dist/`, use `npm run build`.

A interface só mostra os exemplos de `exemplos/*.json` já processados pelo
`gerar_passos.py`, e o testador de cadeias só aceita cadeias até o tamanho
pré-calculado. Para uma gramática nova, crie o JSON em `exemplos/` e rode o
`gerar_passos.py` de novo, ou use o `main.py` direto.

Teclado: ← e → mudam de passo, Home e End vão ao primeiro e ao último, e o
espaço reproduz ou pausa.

## Testes

```bash
pytest
```

O pytest confere o parser, as transições geradas, a linguagem de cada exemplo
e a equivalência entre GLC e AP nos exemplos e em 200 gramáticas aleatórias.
A equivalência usa um gabarito que não depende do AP: `GLC.linguagem` calcula,
por ponto fixo, todas as cadeias curtas que cada não-terminal gera.

Os testes da interface ficam em `web/`:

```bash
cd web
npm test
```

O Vitest confere que os passos exportados reconstroem exatamente o AP do
Python, que cada produção e cada terminal viram uma transição só, e que cada
caminho de aceitação segue as transições do AP.

## Uso de ferramentas baseadas em LLMs

O `parser.py` foi escrito pelo grupo, e o grupo definiu a construção GLC → AP
e o formato de entrada.

Usamos LLMs para:

- Revisão de código
- Escrever a interface web e o `gerar_passos.py`
- Gerar os testes e os exemplos de entrada

Todo o código gerado foi revisado e testado pelo grupo.

## Autores

| Aluno | Matrícula |
|--------|-----------|
| LARISSA VILASBOAS GONDIM | 20250017317 |
| LAURA MORAIS TINE DE OLIVEIRA | 20250017335 |
| MARIA LUIZA UCHOA CAVALCANTI | 20250018118 |
