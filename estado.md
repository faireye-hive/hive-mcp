# Estado do projeto

Atualizado: 2026-12-04
Versão: 0.3.0 experimental (código publicado; nova validação pendente).
Branch: main.

## Evidências de 0.2.0
- GitHub Actions run 47388751616: concluído com sucesso nos jobs Node 22 e 24, incluindo npm ci, build, testes unitários e smoke MCP.
- Base: 7276f38f0d9a080d054076d36f804da413d01b02.
- Testes em nodes reais continuam pendentes.

## Entrega 0.3.0
- 36 ferramentas MCP de leitura (19 anteriores + 17 novas), 2 prompts.
- src/extensions/engine-catalog.ts: índice de 25 contratos documentados; não é inventário completo dos contratos implantados.
- src/extensions/engine-query.ts: find/findOne/getContract, filtros limitados, projeção, índices, paginação, resumo de blocos.
- src/extensions/engine.ts: registro das novas consultas de contratos/tabelas, sidechain, mercado, delegações e NFTs.
- Referência: https://github.com/hive-engine/hivesmartcontracts-wiki (JSON-RPC-server.md, Contract-Action-Index.md, Market-Smart-Contract.md, Tokens-Contract.md, NFT-Contracts.md).
- Commit de implementação: 76d89501211feb2c25f9f5d59145615552f38e6a.
- Suite offline expandida com mocks e smoke MCP para 36 ferramentas e rejeição de operadores perigosos. Resultado da CI da nova versão ainda não confirmado no momento deste registro.
- README, plano.md e estado.md atualizados. Nenhuma chave privada ou transação real.

## Limitações
- Nodes reais ainda não testados. Campos, índices, disponibilidade de endpoints e limites podem variar; especialmente Snaps, trades e Hive Engine.
- Paginação por offset não garante consistência durante alterações da blockchain; nextOffset sinaliza uma possível página seguinte.
- getContract pode retornar formatos diferentes; código-fonte omitido na saída. Catálogo estático não cobre todos os contratos de terceiros.
- Histórico de trades limitado pela tabela; histórico de transferências por conta requer indexador. Consultas de blocos em lote excluídas por custo.
- Limite de 24 mil caracteres não garante encaixe em contexto de 4096 tokens; usar projeção/páginas menores.
- Sem cache persistente/failover nas extensões; dependências herdadas e política de leitura precisam de auditoria. Operações de escrita continuam desativadas.

## Próxima ação
Confirmar CI da 0.3.0, corrigir falhas, validar nodes de leitura. Depois 0.4.0: social, comunidades, Snaps paginados e ferramentas de contas. Consultar plano.md e AGENTS.md.
