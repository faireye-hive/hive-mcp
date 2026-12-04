# Estado do projeto

Atualizado: 2026-12-04
Versão: 0.2.0 experimental (código publicado; validação pendente).
Branch: main.

## Entrega 0.2.0
- 19 ferramentas MCP de leitura, 2 prompts; nomes e argumentos preservados.
- Módulos em src/extensions: openrpc.ts, engine.ts, accounts.ts, social.ts, common.ts e rpc.ts; index.ts coordena o registro.
- Respostas JSON com limite de 24.000 caracteres e indicador de truncamento; não é um limite de tokens.
- Hive Power com validação de ativos e denominador; replies com ordenação determinística, limite e descarte de entradas inválidas.
- Prompt create-post agora prepara rascunho, sem pedir publicação.
- npm test executa suíte offline; npm run test:smoke inicia o servidor compilado e verifica ferramentas, catálogo com fixture e bloqueios.
- GitHub Actions: Node 22 e 24, npm ci, build, testes offline e smoke.
- AGENTS.md instrui colaboradores/agentes a manter este plano e estado atualizados.

## Evidências
- Documentação inicial: b023436b2a444ec79770ebed2a7ba7d78663432c.
- Refatoração: c212dd64aeca3ffca7664d9d7408512fd239105a.
- Versão e testes: 9ffbcbaec92cf71c3062e194b411ea5cffd21478.
- Workflow CI: 732f1a69b672aa5fa55c69b4643b186363deb7b9.
- Consulta inicial dos runs do workflow não retornou execuções. Nenhum build/teste foi confirmado como aprovado nesta sessão.

## Limitações
- APIs reais ainda não validadas; especialmente contratos Hive Engine, campos de preço/pools, identificação de containers e threads Snaps grandes.
- Limites de resposta não garantem caber em contexto de 4096 tokens. Truncamento é explícito, mas paginação específica ainda é necessária.
- Endpoints das novas extensões fixos; sem failover ou cache persistente.
- SDK e dependências herdadas ainda precisam de auditoria; política de leitura ainda requer revisão.
- Escritas e assinatura desativadas. Nenhuma transação real executada.
- Testes legados preservados e separados; podem acessar nodes reais.

## Próxima ação
Consultar Actions e corrigir falhas de CI. Validar ferramentas em nodes reais com consultas somente leitura. Depois iniciar 0.3.0 (Hive Engine genérico).
