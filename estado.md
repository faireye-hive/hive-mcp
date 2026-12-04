# Estado do projeto

Atualizado: 2026-12-04
Versão: 0.6.0 experimental (código publicado; validação pendente).
Branch: main.

## Evidências anteriores
- 0.2.0, 0.3.0 e 0.4.0: CI aprovado nos runs 47388751616, 47390195447 e 47391812850.
- 0.5.0 run 47393888471: build Node 22 aprovado; 72/73 testes aprovados; Node 24 cancelado. Mock reutilizava Response consumida no failover. Corrigido em 39700ed84110df801535eb6fd5d8238996c78981; confirmação pendente.
- npm ci da 0.5.0 reportou 26 vulnerabilidades (5 baixas, 5 moderadas, 13 altas, 3 críticas), impacto runtime não triado. Auditar antes de escrita e exposição pública.
- Nenhuma validação live confirmada.

## Entrega 0.6.0
- 61 ferramentas de leitura (59 anteriores + search_tools e suggest_tools), 2 prompts.
- discovery.ts: índice manual de ferramentas, normalização, sinônimos PT/EN, pesos e filtro por provedor/configuração SQL. Ranking heurístico, sem execução ou rede.
- discovery-tools.ts: cinco recursos/templates MCP; catálogos e descritores com orçamento de resposta.
- openrpc-schema.ts: busca bilíngue, descritores compactos, validação de tipos simples/obrigatoriedade/estrutura; não valida todo JSON Schema.
- OpenRPC e HAFSQL atualizam catálogo sob demanda após 5 minutos; busca por sinônimos.
- Commits de implementação: ba2e6b655ac8e96df6033e4ea51b643dca5a03bd e abd0608a2951c0e1565afb81fdbb361d0a171088.
- Testes offline e smoke atualizados; CI 0.6.0 ainda não confirmada.

## Limitações
- Não é classificador treinado; scores não são probabilidades; pode errar intenção. Índice precisa acompanhar ferramentas novas. Não extrai parâmetros da frase nem executa ferramentas sugeridas.
- Referências complexas de OpenAPI/OpenRPC e validação de esquemas completos ainda pendentes; disponibilidade do HAFSQL real não confirmada.
- Cache volátil, nodes alternativos não validados ao vivo, limites DHive/SQL separados, fallback entre protocolos não implementado.
- Snaps ainda paginados localmente, histórico Hive Engine e swap quote pendentes. Orçamento em caracteres, não tokens.
- Escrita desativada. Dependências precisam de auditoria antes de habilitar assinatura ou serviço público.

## Próxima ação
Confirmar CI 0.6.0, corrigir falhas e auditar dependências. Validar leituras reais. Somente depois iniciar 0.7.0 (assinatura externa e permissões com aprovação humana, sem chaves privadas no MCP). Consultar plano.md e AGENTS.md.
