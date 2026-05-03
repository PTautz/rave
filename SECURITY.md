# Security Policy

## Escopo

Este repositório é um projeto estático de frontend com lógica local de cálculo. Não há backend próprio neste projeto.

## Reportando problemas

Se você identificar:

- possibilidade de XSS
- renderização insegura
- exposição indevida de dados no frontend
- falhas no fluxo de exportação YAML
- comportamento inesperado que possa induzir erro de interpretação

abra uma issue descrevendo:

- cenário
- passos para reproduzir
- impacto observado
- evidências, se possível

## Limites

Como este projeto é um protótipo educacional e de portfólio:

- não deve ser usado como sistema decisório isolado em contextos críticos
- não deve ser tratado como ferramenta regulada
- não deve ser interpretado como substituto de revisão humana especializada

## Medidas atuais

O frontend atual já inclui:

- sanitização de inputs numéricos
- redução de superfícies de `innerHTML`
- CSP para publicação estática
- testes de interface para estados críticos
