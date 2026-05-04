# RAVE

**Rational Automation Value Evaluator**

RAVE é um **framework autoral** para avaliar se uma automação com IA gera valor econômico real ou apenas adiciona custo, fila, revisão e risco sobre um processo que já funcionava.

Este repositório reúne a versão interativa do projeto, desenvolvida como parte de uma trilha de **aprendizado próprio, pesquisa aplicada e portfólio pessoal**. A proposta não é substituir avaliação jurídica, regulatória, médica, financeira ou ética especializada, mas tornar a decisão de automatizar mais **auditável, explicável e comparável**.

## Visão rápida

- framework autoral em evolução
- protótipo interativo funcional
- foco em custo, erro, revisão, falha e gargalo
- governança explícita por severidade
- exportação YAML compatível com o backend Python

## Preview

![Tela principal do RAVE](./docs/assets/rave-home.png)

![Estado de veto S4 no RAVE](./docs/assets/rave-advanced-s4.png)

## Fórmula central

![Fórmula central do RAVE](./docs/assets/iar-formula.svg)

O núcleo do framework compara o custo humano efetivo por tarefa com o custo total de uma automação responsável:

```text
IAR = CHE_t / (CA_t + CV_t + CFE_t + CG_t)
```

Onde:

- `CHE_t`: custo humano efetivo por tarefa
- `CA_t`: custo direto do agente por tarefa
- `CV_t`: custo de validação humana
- `CFE_t`: custo esperado de falha
- `CG_t`: custo de gargalo e espera

Interpretação:

- `IAR > 1`: automação economicamente vantajosa
- `IAR ≈ 1`: zona de incerteza, vale ampliar piloto e medir melhor
- `IAR < 1`: o custo total da automação supera o custo humano
- `S4`: veto estrutural de autonomia, independentemente do IAR

## O que o RAVE avalia

O projeto tenta responder uma pergunta prática:

> Vale a pena automatizar este processo com IA quando colocamos custo, revisão, falha, validação e gargalo na conta?

Em vez de avaliar apenas o custo direto do agente, o RAVE considera:

- custo humano atual
- custo do agente
- custo de validação
- custo esperado de falha
- custo de gargalo operacional
- governança por severidade

## O que esta versão implementa

O app atual cobre o fluxo prático principal do framework:

- severidade `S1` a `S4`
- cálculo de `CHE_t`, `CA_t`, `CV_t`, `CFE_t`, `CG_t` e `IAR`
- posterior Bayesiano para taxa de erro via `Beta(1 + k, 1 + n - k)`
- modos `Rápido`, `Padrão` e `Avançado`
- feedback de governança para `S3`
- veto visual e decisório para `S4`
- exportação de cenário para YAML compatível com o backend Python

## O que ainda está em evolução

O material conceitual original do RAVE é mais amplo do que o frontend atual. A formulação completa discute também:

- Monte Carlo completo
- faixas p10/p50/p90 em mais pontos do modelo
- Erlang C mais detalhado
- entropia de Shannon como sinal auxiliar de ambiguidade
- impacto expandido e governança por setor
- calibração com datasets públicos

Esses temas já aparecem na documentação de origem e orientam o roadmap, mas **nem todos estão implementados com o mesmo nível de profundidade nesta versão web**.

## Modos de uso

- `Rápido`: leitura inicial, menos campos, defaults inteligentes
- `Padrão`: inclui faixas de incerteza e revisão humana
- `Avançado`: expõe parâmetros operacionais extras para cenários mais sensíveis

## Severidade

- `S1`: baixo impacto, erro reversível
- `S2`: impacto moderado, maior necessidade de monitoramento
- `S3`: alto impacto, revisão humana obrigatória
- `S4`: veto de autonomia decisória

## Estrutura do projeto

```text
src/core/        núcleo matemático e regras de decisão
src/ui/          camada de interface, estados, acessibilidade e tooltips
tests/           suíte automatizada
docs/            documentação do framework e manual de uso
Documents/       material de origem usado na migração e documentação
dist/            saída estática para publicação
```

## Tecnologias utilizadas

- HTML
- CSS
- JavaScript modular
- Vite
- Vitest
- Happy DOM
- ESLint
- Prettier
- esbuild

## Sobre as linguagens deste repositório

O GitHub pode destacar principalmente `JavaScript` e `HTML` neste repositório porque a versão publicada aqui prioriza a interface web interativa e sua camada de cálculo em frontend.

Isso não significa que o framework RAVE não tenha relação com Python. A formulação prática do projeto também foi desenvolvida e validada com materiais de referência em Python, especialmente:

- `Documents/rave 2.0/rave_v2.py`
- arquivos de entrada `.yaml` usados no protótipo original

Em outras palavras:

- este repositório publicado enfatiza a implementação web em `HTML`, `CSS` e `JavaScript`
- a origem conceitual e parte do protótipo de referência do RAVE também passam por uma base anterior em `Python`

## Como rodar localmente

Pré-requisitos:

- Node.js `>= 20`

Instalação:

```bash
npm install
```

Desenvolvimento:

```bash
npm run dev
```

Validação:

```bash
npm run lint
npm run test
npm run build
```

Build estático:

- arquivo principal gerado em `dist/index.html`

## Publicação

O repositório já inclui workflow de GitHub Pages em:

- `.github/workflows/deploy-pages.yml`

Depois do primeiro push da `main`, o fluxo esperado é:

1. abrir o repositório no GitHub
2. ir em `Settings > Pages`
3. confirmar `Source = GitHub Actions`
4. deixar o workflow rodar
5. abrir a URL publicada

## Documentação complementar

- [Manual de uso](./docs/USAGE.md)
- [Visão do framework](./docs/FRAMEWORK.md)
- [Autoria, escopo e uso de IA no processo](./docs/AUTHORSHIP.md)

## Fontes internas usadas nesta versão

Os principais materiais-base deste repositório foram consolidados a partir de:

- `Documents/rave_artigo_final.html`
- `Documents/rave_wizard.html`
- `Documents/rave 2.0/rave_v2.py`
- `Documents/rave 2.0/inputs_rapido.yaml`
- `Documents/rave 2.0/inputs_padrao.yaml`
- `Documents/rave 2.0/inputs_avancado.yaml`

## Nota de autoria e processo

O **RAVE é um framework autoral**. A concepção, estrutura conceitual, propósito, framing e decisões de modelagem são de autoria humana.

Uso, reprodução, redistribuição, adaptação ou modificação deste material devem respeitar a autorização da autora.

Ferramentas de IA foram usadas como apoio em etapas diferentes do processo:

- **Perplexity** para pesquisa e levantamento de referências
- **Claude** e **GPT** para cross-check de lógica, estrutura e consistência
- **DeepSeek** para validação de condensação de informação e revisão de documentos gerados

Essas ferramentas foram usadas como suporte de pesquisa, síntese e revisão, não como autoria do framework.
