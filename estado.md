# Estado do projeto

Atualizado: 2026-12-04
Versão: 0.5.0 experimental (código publicado; CI nova pendente).
Branch: main.

## Evidências anteriores
- 0.2.0: GitHub Actions run 47388751616 aprovado em Node 22 e 24.
- 0.3.0: run 47390195447 aprovado em Node 22 e 24.
- 0.4.0: run 47391812850 concluído com sucesso. Base 07290d7f524923ccbb7255df61ee1a4f7ca66f01.
- Nenhuma validação live confirmada.

## Entrega 0.5.0
- 59 ferramentas MCP de leitura (57 anteriores + get_query_route e get_provider_status), 2 prompts.
- src/extensions/router.ts: cache RPC em memória (10s, 128 entradas, 4MB serializados), coalescência, failover sequencial até 3 candidatos, cooldown e método não suportado por node.
- src/extensions/rpc.ts: transporte limitado a 4 HTTP simultâneos, 60 tentativas/minuto, timeout de 7s por tentativa; somente métodos permitidos e endpoints fixos.
- Hive RPC: api.hive.blog, api.deathwing.me, api.openhive.network. Hive Engine contratos: api.hive-engine.com/rpc/contracts e api.primersion.com/contracts. Blockchain Engine: endpoint único.
- src/extensions/providers.ts: seleção por categoria de consulta e métricas locais; nenhuma consulta só para descobrir saúde.
- src/utils/response.ts: orçamento HIVE_MCP_MAX_RESPONSE_CHARS (2000–24000, padrão 24000), compactação e truncamento com registros reais e cursor corrigido.
- HIVE_MCP_CACHE=0 desativa armazenamento de resultados.
- Testes offline de cache, concorrência, expiração, failover, segurança e orçamento; smoke MCP para 59 ferramentas.
- Commits: 8a13595afb6cf64c263f77ff20ba5581b066560c (roteador), f567339e273ff4ad762256e44dcc5bbd0c40876e (registro e testes).
- CI 47393888471: build Node 22 aprovado, 72/73 testes aprovados; mock de erro RPC reutilizava Response consumida no failover. Node 24 cancelado pela matriz. Corrigido mock para criar nova Response por chamada; revalidação pendente.
- npm ci reportou 26 vulnerabilidades (5 baixas, 5 moderadas, 13 altas, 3 críticas); impacto em runtime ainda não triado. Não expor serviço publicamente antes de auditoria.

## Limitações
- Cache volátil; sem garantia de frescor além do TTL local; sem medição de atraso de bloco. Nodes alternativos documentados, não testados ao vivo.
- HAFSQL REST/SQL sem substituição automática: requer mapeamento semântico validado. get_query_route é uma recomendação por categoria, não um classificador de texto ou executor.
- DHive legado, SQL e HTTP têm limites distintos; métricas do roteador não abrangem todas as chamadas. HAFSQL SQL continua opt-in com TLS, não testado.
- Snaps paginação local, ainda sujeita ao limite upstream; histórico Hive Engine e cotação de swaps pendentes.
- Limite em caracteres não equivale a tokens. Se uma linha sozinha exceder o limite, reduzir projeção; não há cache persistente.
- Operações de escrita desativadas, dependências herdadas precisam de auditoria.

## Próxima ação
Verificar CI 0.5.0 e corrigir falhas. Validar leitura em nodes reais. Próxima versão 0.6.0: recursos MCP, descoberta OpenRPC e HAFSQL, pesquisa bilíngue e melhor seleção de ferramentas. Consultar plano.md e AGENTS.md.
