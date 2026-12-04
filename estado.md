# Estado do projeto

Atualizado: 2026-12-04
Versão: 0.7.1 experimental (implementação e auditoria validadas na branch de segurança).
Branch de entrega: main.

## Evidências anteriores
- 0.2.0, 0.3.0, 0.4.0: CI aprovado nos runs 47388751616, 47390195447 e 47391812850.
- 0.5.0: falha inicial de mock corrigida; run 47394455528 aprovado.
- 0.6.0: run 47394924728 aprovado em Node 22 e 24; 87 testes offline. npm ci reportou 26 vulnerabilidades (5 baixas, 5 moderadas, 13 altas, 3 críticas). Runtime ainda não triado.
- Nenhuma validação live confirmada.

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

## Próxima ação
Conferir CI da main após promoção (a matriz candidata já passou); validar RPCs reais e manter auditoria. Próximo estágio: 0.8.0 eventos/monitoramento somente leitura. Carteira e replay ledger continuam pendentes antes de qualquer escrita real. Consultar plano.md e AGENTS.md.
