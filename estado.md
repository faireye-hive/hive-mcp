# Estado do projeto

Atualizado: 2026-12-04
Versão: 0.4.0 experimental (código publicado; CI nova pendente).
Branch: main.

## Evidências anteriores
- 0.2.0: GitHub Actions run 47388751616 aprovado em Node 22 e 24.
- 0.3.0: GitHub Actions run 47390195447 aprovado nos jobs Node 22 e 24. Base ccf0764c697ed27601edc96fb1538f77b72b34be.
- Nenhuma validação live confirmada.

## Entrega 0.4.0
- 57 ferramentas registradas (36 anteriores + 21 novas), 2 prompts.
- Social: perfis, seguidores/seguidos, comunidades, inscritos, inscrições, feed/posts/comentários, notificações, discussões, Snaps paginados localmente.
- Contas: saldos, savings, recompensas, power down, RC.
- HAFSQL REST: OpenAPI dinâmico, GET apenas, caminhos e parâmetros controlados; fixture sintética para testes. URL https://rpc.mahdiyari.info/hafsql/openapi.json não pôde ser aberta pela pesquisa durante a revisão. Nenhuma rota live inventada.
- HAFSQL PostgreSQL: opcional, psql sem shell, host/usuário/banco públicos fixos, senha via ambiente, TLS verify-full, transação READ ONLY, filtros e identificadores controlados, limites, timeout e rate limit. Sem SQL livre. Conexão não testada.
- Referências: https://mahdiyari.gitlab.io/hafsql/ e https://developers.hive.io/apidefinitions/bridge.html.
- Commits: e1c977128a4a692ad6f3c6cc1fc03c2994d6a21e (provedores); c2a34b76193f49c64d229d4c4d610a1c1ab6a83c (social e registro).
- Testes offline de HAFSQL e smoke MCP atualizados; resultado da CI da 0.4.0 ainda não confirmado.

## Limitações
- Não há fallback automático entre RPC, REST e SQL. HAFSQL não substitui Hive Engine.
- OpenAPI suporta apenas parâmetros simples GET; referências não resolvidas e outros tipos não são executados.
- SQL limitado ao schema hafsql; requer psql e CA confiável; sem escrita, joins ou consultas livres. Consultas ainda podem ser caras; preferir filtros seletivos.
- Seguidores/seguidos usam endpoints de compatibilidade, sujeitos a disponibilidade do node.
- Snaps paginação local: ainda baixa replies diretas do RPC, pode atingir 2 MB; offset não é snapshot consistente. Threads aninhadas e busca ainda pendentes.
- Endpoints fixos, sem cache persistente/failover; resposta máxima não garante 4096 tokens. Dependências herdadas ainda requerem auditoria.
- Histórico de transferências Hive Engine e cotação de swaps continuam pendentes. Escrita desativada.

## Próxima ação
Verificar CI 0.4.0, corrigir falhas, validar leitura de providers reais com limites. Próxima versão 0.5.0: cache, failover, orçamento de contexto, saúde de nodes e roteamento seletivo por capacidade. Consultar plano.md e AGENTS.md.
