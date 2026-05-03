# Manual de Uso

## Visão geral

O app do RAVE foi desenhado para ajudar a responder uma pergunta prática:

> Vale a pena automatizar este processo com IA quando colocamos custo, revisão, falha e gargalo na conta?

O fluxo é simples:

1. descrever o cenário
2. classificar a severidade
3. estimar custo humano
4. estimar custo do agente
5. informar erro observado
6. estimar custo de falha
7. calibrar volume, revisão e gargalo
8. interpretar o IAR

## Modos

### Rápido

Use para triagem inicial.

Ideal para:

- PM
- gestor
- analista de negócio
- portfólio de ideias

Características:

- menos campos
- defaults mais inteligentes
- leitura inicial mais rápida

### Padrão

Use quando já existe contexto melhor sobre custos e incerteza.

Ideal para:

- proposta de piloto
- avaliação técnica intermediária
- comparação entre cenários

Características:

- mais campos
- uso de faixas plausíveis
- melhor noção de incerteza

### Avançado

Use quando o cenário tem mais risco operacional e precisa de revisão mais fina.

Ideal para:

- crédito
- compliance
- operações críticas
- filas de revisão relevantes

Características:

- mais parâmetros de operação
- maior visibilidade sobre gargalo
- leitura mais técnica

## Severidade

### S1

Baixo impacto. Erro geralmente reversível.

### S2

Impacto moderado. Ainda pode ser automatizado, mas monitoramento e validação ganham peso.

### S3

Alto impacto. O cálculo continua, mas a decisão exige **revisão humana obrigatória**.

### S4

Veto estrutural. A interface bloqueia autonomia plena e mostra `NÃO AUTOMATIZAR`.

## Campos principais

### Nome do cenário

Serve para identificar o caso no relatório. Não muda o cálculo.

### País / moeda

Afeta a moeda exibida e o multiplicador de custo de trabalho quando o vínculo é CLT.

### Tipo de vínculo

Muda o multiplicador do custo humano:

- `CLT / Empregado`: aplica encargos
- `Terceiro / Contractor`: custo direto
- `PJ / Freelancer`: custo direto

### Salário bruto anual

Base para estimar o custo humano efetivo por tarefa.

### Minutos por tarefa

Tempo médio que uma pessoa leva para concluir a atividade.

### Custo do agente

Quanto custa executar a automação uma vez.

### Erros observados / tamanho da amostra

O frontend usa um posterior Bayesiano simples para não tratar taxa de erro como número “mágico”.

### Custo de falha

Quanto custa quando o agente erra.

### Reversibilidade

Quanto do dano pode ser corrigido depois.

### Volume mensal

Número de tarefas no período. Entra no impacto e no gargalo.

### Percentual com revisão

Fatia do volume que ainda precisa de intervenção humana.

### Capacidade de revisão

Ajuda a estimar pressão sobre a fila humana.

## Como interpretar o painel da direita

### Gauge

O gauge mostra uma leitura visual do resultado.

- Em `S1`, `S2` e `S3`, ele mostra um percentual derivado do IAR
- Em `S4`, o gauge exibe `X` e estado de veto

### IAR real

É a leitura numérica do índice usado pelo modelo.

### Badge de decisão

Resume a recomendação:

- `IMPLANTAR`
- `IMPLANTAR COM MONITORAMENTO`
- `PILOTAR E MEDIR`
- `NÃO IMPLANTAR AGORA`
- `NÃO AUTOMATIZAR`

### Decomposição por tarefa

Mostra como o custo foi dividido entre:

- `CHE_t`
- `CA_t`
- `CV_t`
- `CFE_t`
- `CG_t`

## YAML

O botão de cópia gera um YAML compatível com o backend Python documentado em [Documents/rave 2.0/rave_v2.py](/C:/Users/panto/Rave/Documents/rave%202.0/rave_v2.py).

Isso facilita:

- versionamento de cenários
- comparação entre inputs
- reaproveitamento em análises offline

## Limites de interpretação

O app ajuda a estruturar a decisão, mas não substitui:

- validação jurídica
- avaliação regulatória
- revisão ética especializada
- decisão executiva final

Use o resultado como apoio de análise, não como ordem automática.
