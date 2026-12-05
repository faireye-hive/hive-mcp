# Estado do projeto

Atualizado: 2026-12-04
Versão: 1.0.0-rc.3 (candidata publicada; validação funcional e scan corrigido aprovados).
Branch de entrega: main.

## Evidências anteriores
- 0.2.0, 0.3.0, 0.4.0: CI aprovado nos runs 47388751616, 47390195447 e 47391812850.
- 0.5.0: falha inicial de mock corrigida; run 47394455528 aprovado.
- 0.6.0: run 47394924728 aprovado em Node 22 e 24; 87 testes offline. npm ci reportou 26 vulnerabilidades (5 baixas, 5 moderadas, 13 altas, 3 críticas). Runtime ainda não triado.
- As versões anteriores à candidata não tinham validação live confirmada; ver entrega 1.0.0-rc.1.

## Entrega 0.7.0
- 66 ferramentas registradas: 61 anteriores, status get_write_policy e 4 preparadores de rascunhos; 2 prompts. Rascunhos desativados por padrão; sem escrita na blockchain.
- src/security/drafts.ts: política opt-in, conta fixa, escopos explícitos, destinatários/limite por transferência, validação de operações, envelope de 5 minutos e checksum SHA-256; verifyDraft revalida contra política independente. Hash não autentica usuário nem prova aprovação.
- src/extensions/draft-tools.ts: prepare_hive_vote/comment/post/transfer; nenhum endpoint de aprovação, assinatura ou broadcast. Rascunhos grandes são rejeitados, não truncados.
- scripts/review-draft.cjs: inspeção externa somente leitura; não aprova, assina ou transmite.
- Startup recusa variáveis conhecidas de chaves/senha Hive; módulos legados de assinatura excluídos do build, preservados no código-fonte.
- Catálogo bilíngue sugere rascunhos apenas se escopo permitido. Testes de integridade, expiração, destinatários, quantias, política e smoke com opt-in.
- scripts/audit-dependencies.cjs: npm audit separado runtime/all, com status não zero para runtime high/critical ou indisponibilidade; script e CI informativos enquanto remediação pendente.
- Commits: 93b9308fa7b08a05ce04ae194424b3144baf972e (política e drafts), 6e21f6a5fb1e1b19b18434bb0c767a4bc2a81079 (registro, verificação e testes).
- CI do commit de implementação 6e21f6a5fb1e1b19b18434bb0c767a4bc2a81079: run 47396157183 aprovado em Node 22/24, build, 104 testes offline e 2 smoke tests.
- Auditoria run 47396351309, job 145262785745: runtime 14 vulnerabilidades (2 críticas, 6 altas, 3 moderadas, 3 baixas); total 26 (3 críticas, 13 altas, 5 moderadas, 5 baixas). A auditoria retornou código 1, mas job é informativo (continue-on-error). Críticas runtime: proxy-addr e sha.js; diretas altas: @modelcontextprotocol/sdk e zod; dhive e dependências elliptic/secp256k1 reportadas sem correção automática. Priorizar atualização compatível do SDK, migração Zod e revisão/substituição de DHive; não usar npm audit fix --force sem testes. Não houve alteração de versões de dependências.
- CI do commit final de configuração ainda em execução no momento desta revisão.

## Limitações e bloqueios
- Não há adaptador de carteira real, aprovação humana implementada no cliente, registro persistente de replay, assinatura ou transmissão. A verificação local não substitui confirmação da carteira. Nenhuma transação real efetuada.
- Dependências atualizadas na 0.7.1; auditoria candidata limpa. Não usar chaves reais nem expor serviço público antes da revisão ponta a ponta de segurança.
- Limite de transferência por rascunho, não diário/cumulativo; não consulta saldo. Não há Hive Engine writes, custom_json arbitrário ou alteração de autoridades.
- HAFSQL e nodes reais não validados; fallback entre protocolos, paginação upstream Snaps, referências complexas de esquemas, histórico Engine e cotação swap pendentes.
- Cache volátil, limites SQL separados e orçamento em caracteres. Leituras antes feitas por DHive passam pelo roteador compartilhado.

## Remediação 0.7.1
- Base main 172547f0e7307f279915e9766e2f209d8f40323e; CI 47396490491 concluída com sucesso funcional (auditoria informativa).
- Código candidato remove DHive/dotenv, troca adaptador de leitura, elimina ferramentas de build e Babel não necessárias, fixa SDK 1.32.2 e Zod 4.6.7.
- Testes antigos dependentes de DHive ficam preservados como referência; suíte offline e smoke continuam suportadas, com testes de compatibilidade RPC.
- Lockfile regenerado por npm e npm audit fix sem --force: 79845946697fd33661aba38e214525058b3e9044. Run 47397321015, job 145266200319, passou npm ci, build, 109 testes offline e 2 smoke tests em Node 22; npm audit runtime e total: 0 vulnerabilidades conhecidas. 383 entradas no lockfile; DHive ausente. CI final torna auditoria runtime bloqueante. Workflow temporário de regeneração removido. Run 47397583954: auditoria bloqueante, build, testes offline e smoke aprovados nos jobs Node 22 e 24, no commit 81fb5cc1bcddaace93164b1181f5de0f7a24812e.

## Entrega 0.8.0
- CI 0.7.1 main: runs 47397725981 e 47397720672 concluídos com sucesso.
- 76 ferramentas registradas (66 anteriores + 10 de monitoramento), 2 prompts. Sem nova dependência.
- src/monitoring/model.ts, store.ts, sample.ts, monitor.ts: política de tipos, persistência JSON privada e atômica, lock exclusivo, amostragem RPC, scheduler e fila.
- 6 watchers: preço negociado de token, posts, menções, transferências HIVE/HBD nativas, reservas de pools, Snaps diretos. Primeira observação cria baseline sem alertas antigos; mudanças de preço/pool relativas ao último alerta; deduplicação limitada.
- HIVE_MCP_MONITOR=1 opt-in; HIVE_MCP_MONITOR_DIR opcional. Até 20 watchers, 200 eventos retidos, 4 MB estado, intervalo 60–86400s, tick 5s sequencial, backoff. Reuso RPC limitado/cache. Remoção preserva eventos anteriores.
- get_watch_events usa cursor nextSeq, informa descarte e lacuna por retenção; possível lacuna de fonte quando janela cheia sem sobreposição. Sem promessa de completude ou entrega exatamente uma vez.
- Commits de implementação: 2bd1472daf62fc19c47b99152ba0c3cf2ae954f5 e e4f0b0cfabbb4bc71660d13f5715953287258df5.
- Run intermediário 47398730463 falhou no teste de catálogo (contagem antiga); atualizado na entrega final. Run 47399071977 do commit 41eff078da436fb199df5fe77ef70fa001f33ea0: jobs Node 22 e 24 e auditoria concluídos com sucesso; 124 testes offline em 10 suítes, smoke MCP aprovado, npm audit runtime e total 0 vulnerabilidades conhecidas no momento da execução.
- Sem daemon independente, push, webhooks, histórico completo, confirmação irreversível ou carteira. Só monitora com processo MCP ativo. Nenhum watcher real criado nesta sessão. API real não validada. Lock de crash exige revisão manual antes de remover. Não armazena memos nem corpos completos; texto remoto não é instrução.

## Entrega 0.9.0
- CI 0.8.0 final main 47399231705 aprovado.
- 76 ferramentas preservadas; nenhuma nova dependência. Stdio padrão; HTTP opt-in usando SDK Streamable HTTP stateless JSON, MCP novo por POST, monitor único por processo.
- src/http/config.ts, server.ts, src/server.ts: token obrigatório via env/arquivo, comparação de hash constante, Host explícito, rejeição de Origin, bind loopback padrão, limites de corpo/cabeçalho/conexões/requisições. /healthz liveness sem dados sensíveis.
- HTTP é single-tenant; rascunhos e PostgreSQL desabilitados, acesso de leitura e monitor compartilhado opcional. Sem OAuth, SSE GET, sessões, push ou assinatura. TLS externo exigido para acesso não local; nenhum deploy efetuado.
- Dockerfile multi-stage Node 24, usuário node; Compose loopback, volume privado, root read-only, capabilities removidas. Base por tag, scan de imagem pendente.
- Commit de transporte a5f022136f89445bb26059a1ef1e6e7fdb8f9cb7. Smoke HTTP, CI container e docs adicionados nesta entrega; resultado CI final ainda não confirmado. Run intermediário 47405116699 falhou na compilação por tipos Node de headersTimeout e callback de timeout; corrigidos via propriedades do servidor e listener tipado. Run 47405446161 compilou e passou testes offline, mas o smoke Host via fetch no Node 24 enviou o Host padrão; teste alterado para node:http com cabeçalhos explícitos. Revalidação concluída: run 47405574673 no commit a544baf348ecb1ea82cf70aacc83427b6cb0f78a, jobs Node 22/24, 124 testes offline, 5 smoke, build Docker e teste do container não root/autenticado aprovados; auditoria runtime e total 0 vulnerabilidades conhecidas. Docker Compose não executado separadamente.
- Limites não substituem proteção proxy contra tráfego anônimo. Nenhuma chave real, transação, watcher live ou serviço público iniciado. Validação real dos provedores pendente.

## Entrega 1.0.0-rc.1
- CI final 0.9.0 main 47405725143 aprovada.
- 76 ferramentas preservadas; sem dependências novas. Correção de liberação de slot HTTP somente após retorno do handler; paginação com primeira linha grande não anuncia cursor que não avança.
- scripts/live-check.cjs: consultas públicas somente leitura, resultados resumidos e falhas explícitas; sem chaves, SQL, transações ou watchers. Suite representativa, não cobertura de todas as APIs.
- scripts/check-package.cjs: npm pack --dry-run e inspeção de arquivos; pacote permanece private, sem publicação npm.
- CI adiciona verificação de pacote, Compose e job live separado. Run 47409842401: suite live falhou na validação do cliente SDK (schema de resposta vazio incorreto); não interpretar as 18 falhas como falhas de APIs. Corrigido para schema padrão do SDK. Run 47409996694: 15/20 verificações live aprovadas (Hive social/contas/Snaps, OpenRPC, catálogo HAFSQL e parte Engine); cinco consultas Hive Engine retornaram HTTP 403. O roteador tratava 403 como terminal; ajustado para respeitar recusa do node e selecionar alternativa pública independente previamente configurada, sem repetir no node recusado. Revalidação 47410229267: 20/20 verificações aprovadas; catálogo HAFSQL descobriu /accounts/{username}/follow-counts, mas GET foi pulado pelo filtro anterior. Ajustada verificação para este caminho somente se publicado pelo catálogo. SQL TLS ainda pendente.
- Run final 47410425347 (commit 989523fbddb8d288c355beac871137bf67269b55): seis jobs aprovados; Node 22/24, 126 testes offline, 5 smoke, npm pack dry-run, Docker e Compose com monitor/volume e restart, auditoria runtime/total 0, 21/21 consultas representativas live (Hive, Hive Engine, OpenRPC, HAFSQL REST incluindo GET de follow-counts e status local). Live CI somente manual ou commit [live].
- Pendentes: SQL TLS, cobertura live das demais ferramentas, revisão completa de aplicação e imagem, carteira externa, publicação estável. Não declarar 1.0.0 estável sem evidência.

## Entrega 1.0.0-rc.2
- CI final rc.1: 47410620648 aprovada.
- 76 ferramentas preservadas; nenhuma dependência nova. TLS verify-full permanece obrigatório, CA do sistema quando disponível, GSS desativado para exigir TLS; ambiente libpq isolado. Erros SQL redigem senha; respostas RPC HTTP recusadas são canceladas e limite de corpo usa bytes.
- Novo script test:sql:live verifica TLS e leitura, catálogo, colunas e consulta restrita ao usuário público peak.snaps. CI usa a senha do papel público documentado, não credencial privada. Sem fallback TLS inseguro.
- Run 47411668772, commit ca0e15c31beb648fc11dfbc65f0187d45db29a7e: Node 22/24, 127 offline, 5 smoke, pack, Docker, Compose e audit runtime/total 0 aprovados. RPC/REST: 41/41 verificações live aprovadas. SQL job 145316497527 falhou antes de consultas: servidor não suporta SSL, mas SSL foi exigido. Não houve conexão SQL sem TLS, downgrade ou consulta aos dados. Bloqueio externo confirmado; REST continua disponível.
- Adicionado image-audit explícito ([scan] ou workflow_dispatch) com Trivy action SHA ed142fd0673e97e23eac54620cfb913e5ce36c25 (tag assinada v0.36.0), scanner v0.77.0, OS e bibliotecas, HIGH/CRITICAL bloqueantes inclusive sem correção; run 47411999763 falhou: 23 achados OS (22 altos, 1 crítico) e 19 altos tar do npm global. Nenhuma credencial privada, checkout sem persistência de credenciais no job.

## Entrega 1.0.0-rc.3
- Runtime distroless Node 24 Debian 13; build Node 24 trixie separado. Sem shell/npm no runtime, UID 1000 mantido para volume existente; healthcheck e CI por executável Node. Imagem runtime fixada por digest observado, overlay temporário de libssl corrigida; build stage por tag.
- Revisão focal: duplicidade de cabeçalhos sensíveis HTTP, prazo de 10s para corpo, fechamento de conexão em erros, rejeição de envelopes RPC com ID/versão incompatíveis ou result+error. Testes de regressão.
- SQL experimental local permanece fail-closed; [sql-live] ou dispatch explícito separado de [live]. Provedor público sem TLS conforme rc.2; nenhum downgrade.
- 76 ferramentas, sem novas dependências npm, CHANGELOG, package private. Sem publicação registry, deploy ou transações.
- Run 47417897543: Node 22/24, 128 offline, 5 smoke, Docker/Compose, pack e npm audit 0 aprovados. Trivy: 2 altos (libssl3t64 CVE-2026-107494 e CVE-2026-124709), 0 críticos, npm global removido. Base fixada pelo digest observado; overlay de pacote Debian real libssl3t64 >= 3.5.10-1~deb13u1, extraído de repositório apt autenticado com metadata correspondente. Run 47418198352: pacote real 3.5.10-1~deb13u1 baixado do Debian security; build e smoke Docker/Compose, Node 22/24, auditoria npm e Trivy aprovados, 0 HIGH/CRITICAL, 14 pacotes OS detectados. Nenhuma exclusão do scanner. Ajuste final de formatação do campo Status no metadata e documentação; revalidação final solicitada.

## Ajuste de política HAFSQL rc.3
- Revalidação anterior 47418437456 aprovada. REST agora exige HAFSQL_REST_ENABLED=1 inclusive catálogo/resource, SQL continua HAFSQL_SQL_ENABLED=1 e senha. Nenhuma consulta HAFSQL por padrão, 76 nomes preservados; recomendações excluem providers desligados.
- HAFSQL_SQL_ALLOW_INSECURE=1 escolhe sslmode=disable explicitamente somente para stdio, papel público fixo e senha pública documentada. verify-full permanece padrão; sem fallback automático, credenciais privadas ou SQL remoto. Dados podem ser adulterados/interceptados; não enviar dados privados. Nenhuma conexão plaintext realizada nesta alteração.
- Resultados MCP e resources recebem metadados consultivos de dados não confiáveis/texto; JSON preservado. Guia de segurança do cliente documenta XSS, SSRF de proxy, prompt injection e permissões; não equivale a sanitização de HTML ou auditoria de Vane.
- Commit 5ca3237e68025e554fb8d2c8dfcb3c74bd4bd797; CI do ajuste ainda não confirmada.

## Próxima ação
Conferir CI do ajuste HAFSQL; testar modo plaintext apenas explicitamente. SQL experimental e opcional, sem garantia de integridade do transporte sem TLS; preferir REST HTTPS. Validar ferramentas restantes e revisar segurança de aplicação. Manter assinatura externa pendente e npm privado. Manter CI bloqueante e documentar limitações. Carteira e replay ledger continuam pendentes antes de qualquer escrita real. Consultar plano.md e AGENTS.md.
