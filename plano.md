# Plano de desenvolvimento — Hive MCP

## Regra de continuidade
Antes de alterar código, ler plano.md e estado.md, conferir a branch main e os resultados de CI. Atualizar estado.md a cada entrega com alterações, evidências, limitações e próximo passo. Atualizar este plano quando prioridades mudarem. Não marcar testes como aprovados sem resultado observado. Não registrar segredos.

## 0.2.0 — Estabilização
- [x] Separar registro OpenRPC, Hive Engine, social e contas em módulos, preservando nomes e argumentos das 19 ferramentas.
- [x] Limitar respostas MCP e manter JSON válido, sinalizando truncamento.
- [x] Extrair lógica de Hive Power e replies e melhorar validação.
- [x] Adicionar testes determinísticos, transporte HTTP simulado e smoke test MCP via stdio com fixture OpenRPC.
- [x] Configurar GitHub Actions para npm ci, build e testes offline em Node 22 e 24.
- [x] Atualizar README, versão e estado.md.
- [x] Confirmar resultado de CI: run 47388751616 aprovado em Node 22 e 24.
- [ ] Realizar smoke test de leitura contra nodes reais (sem credenciais), incluindo Snaps e Hive Engine.

## 0.3.0 — Hive Engine genérico
- [x] Consultar wiki e índice de contratos oficiais.
- [x] Índice local de 25 contratos documentados e descoberta de tabelas via getContract.
- [x] Consultas find/findOne com paginação, projeção, índices e validação de filtros.
- [x] Status, transações e blocos da sidechain.
- [x] Order book, trades, delegações, cooldowns, coleções e instâncias NFT.
- [x] Preservar 19 ferramentas anteriores e acrescentar 17.
- [x] Testes offline e smoke test atualizados, documentação e versão.
- [x] Confirmar CI da 0.3.0: run 47390195447 aprovado nos dois jobs.
- [ ] Validar chamadas em nodes reais.
- [ ] Melhorar paginação para respostas truncadas, validar índices suportados e limites dos nodes.
- [ ] Histórico de transferências por conta: requer indexador externo; não confundir com getTransactionInfo.
- [ ] Cotação de swaps e histórico além do limite da tabela de trades: etapa futura.

## 0.4.0 — Social e HAFSQL
- [x] Consultar documentação de Hive Bridge e HAFSQL.
- [x] Perfil, seguidores, comunidades, inscrições, feed, comentários, notificações e discussões.
- [x] Snaps com paginação local, seleção por votos/data e limite de texto.
- [x] Saldos, savings, recompensas, power down e RC.
- [x] HAFSQL REST: descoberta dinâmica de GET via OpenAPI, parâmetros declarados e host fixo.
- [x] HAFSQL PostgreSQL opcional: descoberta de tabelas/colunas e filtros estruturados somente leitura, sem SQL arbitrário.
- [x] Testes offline e smoke, versão, README e documentação.
- [x] Confirmar CI da 0.4.0: run 47391812850 aprovado.
- [ ] Validar catálogo REST real (URL indisponível durante revisão), SQL com TLS e APIs sociais reais.
- [ ] Melhorar paginação upstream dos Snaps, implementar fallback seletivo entre provedores após validação.
- [ ] Histórico/indexação Hive Engine separado do HAFSQL, que é dados Hive/HAF.

## 0.5.0 — Desempenho e roteamento
- [x] Cache RPC em memória com TTL, limite por bytes/entradas e coalescência.
- [x] Failover sequencial Hive e Hive Engine contratos; cooldown e capacidade por método.
- [x] Limites de transporte HTTP nas extensões e métricas observadas.
- [x] Ferramentas get_query_route e get_provider_status, sem consultas de descoberta desnecessárias.
- [x] Orçamento de resposta configurável e paginação com cursor ajustado após truncamento.
- [x] Testes offline, smoke atualizado e documentação.
- [x] Revalidar CI da 0.5.0: run 47394455528 aprovado após corrigir mock.
- [ ] Validar nodes reais.
- [x] Integrar leituras herdadas ao transporte RPC (0.7.1).
- [ ] Integrar métricas SQL e cache persistente se necessário.
- [ ] Validar equivalência de consultas HAFSQL/RPC para fallback seletivo entre protocolos; não implementar substituição genérica insegura.
- [ ] Redundância da sidechain blockchain e validação de head lag/frescor.
- [ ] Classificação de intenção em linguagem natural fica no cliente ou etapa futura.

## 0.6.0 — Descoberta inteligente
- [x] Corrigir mock de failover da 0.5.0.
- [x] Catálogo local das 61 ferramentas, busca bilíngue e ranking determinístico.
- [x] search_tools e suggest_tools, sem chamadas externas para descobrir ferramentas.
- [x] Recursos MCP de ferramentas, OpenRPC, métodos, contratos e HAFSQL.
- [x] Busca bilíngue em OpenRPC/HAFSQL, TTL de catálogos e validação básica de parâmetros.
- [x] Testes offline e smoke, versão e documentação.
- [x] Confirmar CI da correção e da 0.6.0: runs 47394455528 e 47394924728 aprovados.
- [x] Auditar dependências; remediação na 0.7.1.
- [ ] Validar APIs reais, referências complexas OpenAPI/OpenRPC e seleção com prompts diversos.

## 0.7.0 — Segurança e fronteira de assinatura externa
- [x] Confirmar CI da 0.6.0 (87 testes aprovados; Node 22 e 24).
- [x] Política opt-in por conta e operação, limite por transferência e destinatários permitidos.
- [x] Rascunhos de voto, comentário, post e transferência HIVE/HBD; hash, expiração e autoridade.
- [x] Verificador externo independente e CLI local de inspeção; nenhuma aprovação/sign/broadcast no MCP.
- [x] Recusar variáveis de chaves privadas no startup e excluir código legado de assinatura do build.
- [x] Criar auditoria separada de dependências runtime e totais e documentar resultados anteriores.
- [x] Testes offline, smoke MCP e documentação.
- [x] Confirmar testes do commit de implementação: run 47396157183 aprovado nos dois Nodes, 104 testes offline e 2 smoke tests.
- [x] Auditoria runtime observada: run 47396351309, job 145262785745, 14 vulnerabilidades (2 críticas, 6 altas, 3 moderadas, 3 baixas); total 26. Remediação pendente.
- [x] Confirmar CI do commit final da 0.7.0: 47396490491 (auditoria informativa).
- [x] Corrigir dependências vulneráveis identificadas no audit (0.7.1); manter revisão de segurança antes de ligar carteira ou HTTP.
- [ ] Adaptador real de carteira (ex. Hive Keychain), consentimento humano em interface confiável, replay ledger e teste ponta a ponta sem fundos reais.
- [ ] Validar leituras reais e limites/capacidades dos provedores.

## 0.7.1 — Remediação de dependências
- [x] Confirmar baseline da CI 0.7.0.
- [x] Remover DHive e dependências diretas desnecessárias; migrar leituras herdadas para transporte RPC limitado.
- [x] Migrar SDK MCP para 1.32.2 e Zod 4.6.7, adaptar schemas e manter 66 ferramentas.
- [x] Regenerar package-lock.json com npm; run 47397321015: build, 109 testes offline, 2 smoke e audit runtime 0 em Node 22.
- [x] Auditoria total 0; tornar falha runtime bloqueante na CI.
- [x] Validar branch de remediação em Node 22; manter escrita desativada.
- [x] Confirmar CI candidata final em Node 22/24 e audit bloqueante: run 47397583954.
- [x] Conferir CI da main após promoção: runs 47397725981 e 47397720672 concluídos com sucesso.

## 0.8.0 — Monitoramento e eventos
- [x] Conferir CI da 0.7.1 na main.
- [x] Monitor opcional local, estado JSON privado e persistente, lock de processo, fila limitada e sequência.
- [x] Watchers de preços, publicações, menções, transferências nativas, reservas de pools e Snaps.
- [x] Baseline inicial, deduplicação limitada, backoff, execução sequencial e limites.
- [x] Ferramentas de gestão e leitura paginada de eventos; catálogo bilíngue e opt-in.
- [x] Testes offline e smoke, documentação e versão.
- [x] Confirmar CI 0.8.0: run 47399071977; Node 22 e 24, build, 124 testes offline, smoke e auditoria bloqueante aprovados; runtime e total 0 vulnerabilidades conhecidas.
- [ ] Validar APIs reais.
- [ ] Melhorar detecção de lacunas, cursores upstream, finality e backfill.
- [ ] Serviço independente, push/webhooks ou integração cliente: etapa futura, sem escrita automática.

## 0.9.0 — Transporte HTTP e Docker
- [x] Conferir CI da 0.8.0 main: run 47399231705 aprovado.
- [x] Streamable HTTP stateless JSON, stdio preservado, instância MCP por request e monitor compartilhado.
- [x] Bearer obrigatório, Host allowlist, rejeitar Origin, loopback padrão, limites HTTP.
- [x] Bloquear rascunhos e SQL no modo remoto; sem chaves, assinatura ou broadcast.
- [x] Docker multi-stage, usuário não root, Compose loopback e volume.
- [x] Smoke HTTP, testes de rejeição, CI container e documentação.
- [x] Confirmar CI 0.9.0: run 47405574673 aprovado em Node 22/24, 124 testes offline, 5 smoke, build/execução Docker e auditoria runtime/total 0. Falhas intermediárias corrigidas.
- [ ] Validar APIs reais e configuração Compose em ambiente de usuário.
- [ ] Revisar segurança de aplicação, TLS proxy, OAuth/multi-tenant se necessário; sem deploy público nesta entrega.

## 1.0.0-rc.1 — Candidata de estabilização
- [x] Confirmar CI final 0.9.0: run 47405725143 aprovado.
- [x] Revisar contagem de concorrência HTTP e paginação bloqueada por orçamento.
- [x] Suite live somente leitura, testes de regressão, manifest de pacote npm e CI Compose.
- [x] Preservar 76 ferramentas, stdio/HTTP e política de não assinatura.
- [x] Confirmar CI candidata e resultados live: run 47410425347, Node 22/24, 126 offline, 5 smoke, Docker, Compose, pacote e auditoria 0; 21/21 verificações representativas live aprovadas.
- [x] Validar REST GET real HAFSQL (/accounts/{username}/follow-counts).
- [ ] Validar SQL com TLS e cobertura restante das APIs.
- [ ] Revisar segurança ponta a ponta e scan de imagem; publicação npm somente mediante autorização.

## 1.0.0-rc.2 — Validação ampliada e segurança
- [x] Conferir CI final rc.1: 47410620648 aprovada.
- [x] Reforçar TLS PostgreSQL, CA do sistema, isolamento libpq e descarte de resposta RPC recusada.
- [x] Adicionar verificação SQL pública somente leitura e ampliar testes de Hive/Engine.
- [x] Run 47411668772: 127 testes offline, 5 smoke, Docker, Compose, npm pack e auditoria 0 aprovados; 41/41 checks live RPC/REST aprovados.
- [ ] SQL live: servidor público não suporta SSL (run 47411668772); preservar verify-full, não rebaixar segurança. Aguardar suporte TLS pelo provedor ou alternativa confiável.
- [x] Adicionar CI explícita de scan de imagem (Trivy action fixada por SHA, versão do scanner fixa, HIGH/CRITICAL bloqueantes).
- [x] Scan rc.2 47411999763: 23 achados OS (1 crítico), 19 altos npm/tar global; remediar imagem na rc.3.

## 1.0.0-rc.3 — Redução da superfície de ataque e distribuição
- [x] Confirmar auditoria rc.2 e identificar origem dos 42 achados.
- [x] Runtime distroless Node 24 Debian 13, sem npm/shell; preservar UID 1000 e volume.
- [x] Rejeitar cabeçalhos HTTP duplicados, prazo de leitura do corpo e envelope RPC inconsistente; regressões.
- [x] Separar SQL live opcional do teste RPC/REST; manter verify-full obrigatório e falha explícita no job SQL.
- [x] CHANGELOG e documentação de distribuição; npm permanece privado.
- [x] CI funcional rc.3 47417897543: 128 offline, 5 smoke, Docker/Compose, pack, audit npm 0; Trivy reduziu 42 a 2 altos libssl3t64.
- [x] Confirmar scan após overlay de pacote Debian corrigido e base por digest: run 47418198352, 0 HIGH/CRITICAL e 14 pacotes OS detectados.
- [x] Revalidação final após ajuste de metadata: 47418437456 aprovada.
- [x] Fixar digest da base runtime.
- [ ] Revisão de segurança de aplicação mais ampla; carteira e SQL continuam experimentais/pendentes.

## Ajuste de política HAFSQL na rc.3
- [x] REST e SQL independentes, desativados por padrão; descoberta/recursos respeitam a configuração.
- [x] SQL plaintext somente em stdio, opt-in duplo, endpoint/papel/senha públicos fixos, sem downgrade automático; manter SELECT limitado e READ ONLY.
- [x] Metadados consultivos de dados não confiáveis; guia de renderização segura e prompt injection no cliente.
- [ ] Confirmar CI e testar explicitamente PostgreSQL plaintext em ambiente autorizado; auditoria do frontend do assistente permanece separada.

## Próximas versões
- 1.0.0 estável: somente após evidências e resolução de bloqueios relevantes.

Escopo: preservar licença ISC e atribuições; somente leitura por padrão. Priorizar compatibilidade e testes antes de adicionar ferramentas.
