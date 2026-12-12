# Plano de Adequação à LGPD — AgendaMed

**Projeto:** AgendaMed (MW Technology)  
**Data de criação:** 12 de dezembro de 2026  
**Objetivo:** Guiar e rastrear todas as adequações técnicas e documentais necessárias para que o AgendaMed (API, Web e Mobile) esteja em conformidade com a **Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD)**, com atenção especial ao tratamento de **dados pessoais sensíveis de saúde** (Art. 5º, II e Art. 11).

> **Regra de preservação (`AGENTS.md`):** Nenhuma etapa deste plano pode quebrar fluxos existentes, regras de negócio, permissões ou o layout mobile já homologado. Toda alteração crítica na API ou frontend deve ser acompanhada de testes automatizados.

---

## 1. Status Atual (O que já está implementado)

| Controle | Status | Referência no Código |
| :--- | :--- | :--- |
| Política de Privacidade e Termos de Uso públicos (`/privacidade`, `/termos`) | ✅ Concluído | `frontend/src/screens/LegalScreen.tsx` |
| Canal oficial de contato LGPD (`contato.moduloweb@gmail.com`) | ✅ Concluído | `frontend/src/screens/LegalScreen.tsx` |
| Exclusão da própria conta pelo titular (Art. 18, VI) | ✅ Base pronta (revisar storage/cascata na Fase 2) | `api/src/routes/user.router.ts` (`deleteOwnAccount`) |
| Segurança de transporte e acesso (HTTPS, JWT, `ADMIN` vs. cuidador, multi-tenant) | ✅ Concluído | `api/src/` |
| RLS (Row Level Security) habilitado nas 11 tabelas do Supabase | ✅ Concluído | Supabase (staging e produção) |
| Aviso de dados fictícios e restrição de dados sensíveis no Programa Beta (`/beta`) | ✅ Concluído | `frontend/src/screens/BetaLandingScreen.tsx` |

---

## 2. Roadmap Técnico de Implementação

### Fase 1 — Consentimento Explícito e Rastreável (Prioridade Máxima)
*Base legal: Arts. 7º, 8º e 11, I da LGPD.*

- [x] **1.1. Schema & Migração Prisma (`api/`):**
  - Adicionar campos no modelo `User`:
    - `termsAcceptedAt` (`DateTime?`)
    - `termsVersion` (`String?`)
    - `privacyAcceptedAt` (`DateTime?`)
    - `privacyVersion` (`String?`)
    - `healthDataConsentAt` (`DateTime?`)
  - Criar migração segura (`20261212195500_add_lgpd_consent_fields`) e aplicar em `staging` e `production` ✅.
- [x] **1.2. API de Registro e Aceite (`api/`):**
  - Exigir aceite explícito nos endpoints de cadastro (e-mail/senha e convite de cuidador) para novas contas.
  - Criar endpoint autenticado `POST /api/users/me/consent` para registrar aceite/atualização de versão de usuários já existentes (e contas Google novas).
  - Retornar status do consentimento em `GET /api/auth/me` e no login.
  - Adicionar testes unitários (`auth.consent.test.ts`) validando bloqueio sem aceite e registro correto de data/versão.
- [x] **1.3. Cadastro Web (`frontend/`):**
  - Adicionar checkbox explícito (`LgpdConsentCheckbox.tsx`, desmarcado por padrão) com links para `/termos` e `/privacidade` e destaque para consentimento de dados sensíveis de saúde.
  - Exibir modal de atualização de aceite (`LgpdConsentModal.tsx`) para usuários antigos que ainda não possuem `healthDataConsentAt`.
- [x] **1.4. Cadastro Mobile (`mobile/`):**
  - Replicar o checkbox explícito no cadastro mobile (`AuthScreen.tsx`) e o modal de aceite (`LgpdConsentModal.tsx`) para contas antigas, preservando o layout homologado.

---

### Fase 2 — Direitos do Titular no App (Art. 18)
*Base legal: Art. 18 (acesso, portabilidade, revogação e eliminação).*

- [x] **2.1. Exportação / Portabilidade de Dados (`api/` + `frontend/` + `mobile/`):**
  - Criado endpoint autenticado `GET /api/users/me/export` retornando pacote JSON estruturado (`AgendaMed-LGPD-Export-v1`) com dados do titular e, conforme permissão no `tenantId`, pacientes, medicamentos, histórico, consultas e metadados de documentos (sem `passwordHash`).
  - Adicionado botão **"Exportar Meus Dados (LGPD)"** na tela de Perfil (Web com download `.json` e Mobile com compartilhamento nativo).
  - Coberto por testes automatizados (`api/src/usecases/user.export.test.ts`) validando isolamento multi-tenant e ausência de credenciais.
- [x] **2.2. Auditoria Completa da Exclusão de Conta (`deleteOwnAccount`):**
  - Auditado `deleteOwnAccount`: transfere posse do tenant quando há outros membros, promove próximo ADMIN se necessário, remove `pushSubscription`, desvincula pacientes/tenant, anonimiza PII (`name`, `email`, `phoneWhats`, `passwordHash`) e executa exclusão física com fallback anonimizado em caso de FK (3 testes passando).
- [x] **2.3. Seção "Privacidade e Dados (LGPD)" no Perfil:**
  - Exibição da versão do consentimento vigente (`privacyVersion`) e atalhos centralizados para Privacidade, Exportar Meus Dados (LGPD) e Excluir Minha Conta no Web e Mobile.

---

### Fase 3 — Trilha de Auditoria, Retenção e Textos Legais
*Base legal: Arts. 15, 16, 33 e 46 da LGPD.*

- [ ] **3.1. Trilha de Auditoria (`AuditLog`):**
  - Criar tabela `AuditLog` (`id`, `tenantId`, `userId`, `action`, `resourceType`, `resourceId`, `createdAt`, sem armazenar conteúdo médico sensível no log).
  - Registrar eventos críticos: download/visualização de documento médico, criação/edição/exclusão de medicamento, convite/remoção de cuidador, exportação de dados e exclusão de conta.
- [ ] **3.2. Política de Retenção:**
  - Definir e documentar prazos de retenção para contas ativas, contas inativas, backups e logs de auditoria.
- [ ] **3.3. Atualização de `/privacidade` e `/termos` (`LegalScreen.tsx`):**
  - Listar explicitamente as bases legais por categoria de dado.
  - Listar operadores/suboperadores utilizados (Supabase, Google Cloud, Vercel, Mercado Pago, provedor de notificações).
  - Incluir cláusula clara sobre transferência internacional de dados (Art. 33).
  - Indicar claramente o canal/Encarregado de Dados (DPO) da MW Technology.
  - Versionar os documentos (ex.: `v1.1 — 2026-12`) alinhado ao campo `privacyVersion` / `termsVersion`.

---

## 3. Frente Documental e Jurídica (Fora do Código)

- [ ] **D.1. ROPA (Registro das Operações de Tratamento):** criar rascunho técnico em `docs/LGPD_ROPA.md` mapeando tabelas, dados coletados, finalidade, base legal, operadores e retenção.
- [ ] **D.2. RIPD (Relatório de Impacto à Proteção de Dados Pessoais):** criar rascunho técnico em `docs/LGPD_RIPD.md` (altamente recomendado pela ANPD para dados de saúde).
- [ ] **D.3. Encarregado (DPO) / Agente de Pequeno Porte:** formalizar o responsável pelo canal LGPD na MW Technology (Resolução CD/ANPD nº 2/2022).
- [ ] **D.4. DPAs dos Provedores:** arquivar os Data Processing Agreements de Supabase, Google Cloud, Vercel e Mercado Pago.
- [ ] **D.5. Revisão Jurídica Final:** submeter os textos finais de `/privacidade`, `/termos`, ROPA e RIPD a um advogado especialista em LGPD.

---

## 4. Controle de Execução

| Fase | Status | Branch / Commit | Observações |
| :--- | :--- | :--- | :--- |
| Fase 1 — Consentimento Explícito | ✅ Concluída | `ccd6861` (`staging`) | Migração aplicada em `staging` e `production` |
| Fase 2 — Direitos do Titular | ✅ Implementada | Aguardando commit/push | API (54 testes), Web (40 testes) e Mobile (`tsc --noEmit`) validados |
| Fase 3 — Auditoria e Textos Legais | ⏳ Pendente | — | — |
| Frente Documental / Jurídica | ⏳ Pendente | — | Pode rodar em paralelo |
