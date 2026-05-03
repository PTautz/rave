# RAVE Framework

## O que é

RAVE significa **Rational Automation Value Evaluator**. É um framework autoral para avaliar automação com IA de forma mais honesta sobre custo, erro, revisão, capacidade operacional e risco.

Em vez de perguntar apenas “quanto custa rodar o agente?”, o RAVE pergunta:

- quanto custa o humano hoje?
- quanto custa o agente por tarefa?
- quanto custa revisar?
- quanto custa errar?
- quanto custa gerar fila?
- o domínio permite autonomia real?

## Ideia central

O framework parte de um princípio simples:

> automação com IA não deve ser avaliada apenas pelo custo direto de execução, mas pelo custo total de uma automação responsável.

## Fórmula principal

```text
IAR = CHE_t / (CA_t + CV_t + CFE_t + CG_t)
```

### CHE_t

Custo humano efetivo por tarefa.

No protótipo atual:

```text
CHE_t = (salário × multiplicador_trabalho) / (horas_produtivas × tarefas_por_hora)
```

### CA_t

Custo do agente por tarefa.

No frontend atual, entra como custo direto informado pelo usuário.

### CV_t

Custo de validação humana.

Modela o tempo gasto revisando tarefas encaminhadas pelo agente.

### CFE_t

Custo de falha esperado.

No protótipo atual:

```text
CFE_t = taxa_erro_posterior × custo_falha × (1 - reversibilidade)
```

### CG_t

Custo de gargalo.

No frontend atual, entra por aproximação linear baseada em volume, percentual revisado, capacidade mensal e custo de espera.

## Erro com posterior Bayesiano

O protótipo usa:

```text
Beta(1 + k, 1 + n - k)
```

Onde:

- `k`: erros observados
- `n`: tamanho da amostra

Isso evita tratar uma taxa de erro observada como certeza absoluta.

## Governança por severidade

O RAVE separa cálculo econômico de governança.

### S1

Baixo impacto. IAR decide.

### S2

Impacto moderado. IAR continua decidindo, mas com mais cautela operacional.

### S3

Alto impacto. O cálculo continua, mas a recomendação precisa preservar revisão humana.

### S4

Veto estrutural de autonomia. O sistema não deve decidir sozinho.

## Modos de entrada

O material-base do projeto organiza o framework em três níveis de uso:

- `Rápido`
- `Padrão`
- `Avançado`

Esses modos representam diferentes profundidades de input, não frameworks distintos.

## Coerência entre teoria e protótipo

Esta implementação web é fiel ao **núcleo operacional** do RAVE, mas ainda não cobre toda a formulação expandida presente nos documentos de origem.

### Implementado hoje

- custo humano
- custo do agente
- custo de validação
- custo esperado de falha
- custo de gargalo
- severidade e veto
- posterior Bayesiano
- exportação YAML

### Em evolução

- Monte Carlo completo no frontend
- uso mais amplo de p10/p50/p90
- entropia de Shannon
- variantes mais ricas de gargalo
- baseline expandido
- calibração setorial baseada em datasets públicos

## Escopo correto de publicação

O jeito mais honesto de apresentar o projeto é:

- framework autoral em evolução
- protótipo interativo funcional
- ferramenta educacional e exploratória
- peça de portfólio técnico com base conceitual própria

Esse enquadramento preserva o valor do projeto sem exagerar o nível de maturidade do produto.
