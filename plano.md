# Plano de desenvolvimento — Hive MCP

## Regra de continuidade
Antes de alterar código, ler plano.md e estado.md, conferir a branch main e os resultados de CI. Atualizar estado.md a cada entrega com alterações, evidências, limitações e próximo passo. Atualizar este plano quando prioridades mudarem. Não marcar testes como aprovados sem resultado observado. Não registrar segredos.

## 0.2.0 — Estabilização
- [ ] Separar registro OpenRPC, Hive Engine, social e contas em módulos, preservando os nomes e argumentos das 19 ferramentas existentes.
- [ ] Limitar respostas MCP, preservar JSON válido e distinguir truncamento de erro.
- [ ] Extrair lógica testável de Hive Power e ordenação de replies, melhorar validação.
- [ ] Adicionar testes determinísticos sem rede e smoke test MCP via stdio.
- [ ] Configurar GitHub Actions para npm ci, build e testes offline.
- [ ] Atualizar README, versão e estado.md; registrar pendências de validação real.

## Próximas versões
- 0.3.0: Hive Engine genérico (contratos, tabelas, find, findOne, blocos, transações e mercado).
- 0.4.0: ferramentas sociais, comunidades, Snaps paginados e contas.
- 0.5.0: failover, cache, limites globais e métricas.
- 0.6.0: recursos MCP, catálogo OpenRPC aprimorado e pesquisa bilíngue.
- 0.7.0: assinatura externa e aprovação explícita; nenhuma chave privada no MCP.
- 0.8.0: eventos e monitoramento.
- 0.9.0: transporte HTTP autenticado, Docker e documentação.
- 1.0.0: estabilização e publicação.

Escopo: preservar licença ISC e atribuições; somente leitura por padrão. Priorizar compatibilidade e testes antes de adicionar ferramentas.
