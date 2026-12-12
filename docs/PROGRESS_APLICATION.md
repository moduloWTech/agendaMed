# Relatório de Progresso: AgendaMed

Este documento registra o histórico de desenvolvimento, a situação atual da aplicação (em qual "pé" estamos) e os próximos passos para a evolução do produto.

---

## 1. O que já foi feito (Concluído) ✅

### Adequação à LGPD — Fase 3 (Auditoria, Segurança e Textos Legais)

- Criada a tabela `AuditLog` (`20261212220000_add_audit_log`, já aplicada em `staging` e `production` com RLS habilitado no Supabase) e o serviço não-bloqueante `recordAuditLog` (`audit.service.ts` + `audit.service.test.ts` — 56/56 testes na API), registrando eventos críticos de consentimento, exportação e exclusão sem armazenar dados clínicos.
- Atualizados `/privacidade` e `/termos` (`LegalScreen.tsx`, versão `2026-12`) com bases legais completas (Arts. 7º e 11), operadores e transferência internacional (Art. 33 + Res. CD/ANPD nº 19/2024), política de retenção (Arts. 15 e 16), comunicação de incidentes em até 3 dias úteis (Art. 48 + Res. CD/ANPD nº 15/2024) e canal do Encarregado/DPO (Art. 41 + Res. CD/ANPD nº 2/2022 e nº 18/2024).
- Gerados os rascunhos técnicos de governança [LGPD_ROPA.md](LGPD_ROPA.md) e [LGPD_RIPD.md](LGPD_RIPD.md) para revisão jurídica final.

### Adequação à LGPD — Fase 2 (Direitos do Titular — Art. 18)

- Implementada a rota autenticada `GET /api/users/me/export` (`AgendaMed-LGPD-Export-v1`) com exportação estruturada dos dados do titular e da família, respeitando isolamento estrito por `tenantId` (e vínculos de paciente para cuidadores) e sem expor credenciais (`user.export.test.ts` — 54/54 testes na API).
- Adicionado o botão **Exportar Meus Dados (LGPD)** e exibição da versão do consentimento vigente no Perfil Web (download `.json`) e no Perfil Mobile (compartilhamento nativo), sem alterar layouts homologados (40/40 testes Web + build limpo + `tsc --noEmit` Mobile sem erros).
- Auditado `deleteOwnAccount` (transferência de posse, limpeza de push, anonimização de PII e fallback seguro em FK).

### Adequação à LGPD — Fase 1 (Consentimento Explícito e Rastreável)

- Adicionados 5 campos de consentimento LGPD no modelo `User` (`termsAcceptedAt`, `termsVersion`, `privacyAcceptedAt`, `privacyVersion`, `healthDataConsentAt`) via migração `20261212195500_add_lgpd_consent_fields`, já aplicada nos bancos de `staging` e `production`.
- API atualizada para exigir consentimento explícito no cadastro (`/api/auth/register`) e no aceite de convite (`/api/auth/accept-invite`), além da nova rota autenticada `POST /api/users/me/consent` para usuários existentes/Google OAuth e cobertura de testes em `auth.consent.test.ts` (52/52 testes passando).
- Web (`frontend/`) e Mobile (`mobile/`) atualizados com checkbox explícito de consentimento (Termos, Privacidade e dados sensíveis de saúde — Art. 11) e modal de confirmação para contas anteriores sem consentimento registrado (40/40 testes Web + build limpo + `tsc --noEmit` Mobile sem erros).
- Plano completo de adequação documentado em [PLANO_ADEQUACAO_LGPD.md](PLANO_ADEQUACAO_LGPD.md).

### Landing Page Pública do Programa Beta (`/beta`)

- Implementada a rota pública `/beta` no `frontend/` (`BetaLandingScreen.tsx`, `betaLinks.ts` e registro em `main.tsx` antes do `AuthProvider`), acessível sem login e preservada ao recarregar a página.
- Estrutura completa conforme [LANDING_PAGE_BETA.md](LANDING_PAGE_BETA.md): cabeçalho fixo com CTA *Quero participar*, Hero vibrante com apresentação do app (sem apelo de venda), 6 benefícios, vitrine acolhedora, seção `#participar` em 2 passos com reforço em destaque para usar a mesma conta Google nos dois passos, orientações de 15 dias + feedback/suporte, FAQ e rodapé institucional.
- Validada com 40/40 testes unitários (`npm test -- --run`) e build de produção (`npm run build`) sem erros.

### Bônus do plano Família no Android

- O Perfil Android distingue o bônus do plano pago vigente, mostra a contagem de dias e informa o retorno ao Gratuito sem cobrança. Após o vencimento, o administrador recebe orientação para assinar na web. O código ainda precisa ser publicado em um novo AAB.
- Os dois avisos por e-mail, um antes do vencimento e outro no vencimento, estão planejados em [Monetização](MONETIZACAO.md). A página web de assinatura passou a oferecer adesão ao titular durante o bônus. Ainda falta publicar e homologar o checkout antes de ativar os avisos.
- A adesão foi publicada em staging, onde o início do checkout retornou HTTP 502. A consulta de assinaturas com a credencial local respondeu HTTP 200. Foi adicionado diagnóstico para registrar a operação, o status HTTP e o identificador da requisição do Mercado Pago no Cloud Run. Falta publicar o diagnóstico e repetir o teste em staging.
- O responsável pelo AgendaMed relata que já conseguiu usar o checkout com uma conta de teste do Mercado Pago. A configuração usada nesse teste não foi registrada. Não há confirmação de ativação das credenciais e do webhook de produção nem de uma cobrança real reconhecida pelo AgendaMed. A causa do erro atual em staging ainda precisa ser confirmada.

### Digitação de horários na web e no Android

- Os formulários de medicamentos e consultas usam dois campos, hora e minutos. O foco avança após dois dígitos válidos, e os minutos omitidos assumem `00` no salvamento. As entradas inválidas mostram uma mensagem antes do envio.
- A API continua recebendo horários em `HH:mm`. A melhoria está pendente de publicação web e validação do teclado em um aparelho Android.

### Restauração da sessão no Android

- A API disponibiliza a rota autenticada `GET /api/auth/me` que o Android já chama ao reabrir. A rota devolve os dados do próprio perfil e usa as verificações existentes de sessão e acesso da família.
- A versão publicada respondia HTTP 404 à chamada, o que fazia o app apagar o token salvo. A correção está pendente de publicação e de teste de reabertura e entrega dos lembretes em um aparelho.

### Bônus de 15 dias do plano Família

- Famílias novas inscritas no faturamento recebem 15 dias de acesso a partir da criação, com `BILLING_ENABLED=true` e `BILLING_ENROLL_NEW_TENANTS=true`. A API usa `trialUntil` para o bônus e `paidUntil` para a assinatura. No vencimento do bônus, a família passa ao Gratuito se não tiver período pago vigente.
- A migração adiciona uma coluna opcional e preserva as famílias existentes. O bônus é concedido no cadastro, sem checkout ou cobrança.
- O fluxo foi validado nas rotas reais da API com dois usuários fictícios em um esquema temporário de staging, removido depois. Após o vencimento, o titular continuou com acesso, novos convites foram bloqueados e a API recusou o acesso do cuidador com a sessão ainda aberta. A simulação de validade paga reativou o vínculo existente.
- A migração Prisma foi aplicada e verificada nos bancos de staging e produção. A API foi publicada nos dois ambientes, e o cadastro pela API publicada de staging confirmou os 15 dias sem cobrança.
- O perfil web usa `trialUntil` e `paidUntil` para mostrar quantos dias faltam no bônus e avisar sobre o retorno ao Gratuito. A confirmação com um novo cadastro pelo navegador depende da publicação do frontend. A exibição no Android e o tratamento de avisos locais já agendados continuam pendentes.

### 🖥️ Design Multi-Dispositivo (Desktop & Tablet Dedicado)
- **Regra de Ouro do Mobile Mantida:** O layout mobile PWA/TWA permaneceu 100% homologado e intocado.
- **Login Split-Screen (60/40):** Hero de branding à esquerda com card institucional e formulário limpo à direita com suporte a OAuth do Google.
- **Desktop Navbar & AuthLayout:** Header superior integrado com alternador de tema Dark/Light, badge do paciente ativo, links de navegação e menu de usuário com logout. Ocultação automática da BottomNav no desktop (`md:hidden`).
- **Agenda Médica & Cards Inteligentes:**
  - Split-grid de 2 colunas no desktop com widget de calendário semanal interativo à esquerda e linha do tempo de medicamentos à direita.
  - **Campos Estruturados no Formulário:** Separação estrita de Dosagem (limite rígido de 5 caracteres, ex: `50mg`, `20ml`, `1cp`) e Recomendações/Comentários (limite de 50 caracteres, ex: `Tomar após o almoço com água`).
  - **Card de Medicamento Limpo com Modal de Recomendações:** A dosagem curta fica visível no badge do card, e quando há recomendações cadastradas, é exibido o link interativo *"Recomendações"* que abre um modal limpo e acessível (`RecommendationsModal.tsx`), mantendo a linha do tempo organizada e sem quebras de layout.
- **Consultas Médicas & Exames:** Hero banner institucional, cards em grid de 3 colunas, badges de alerta intensivo pulsante e modal de agendamento expandido em 2 colunas (`max-w-2xl`).
- **Prontuário & Cofre Digital:** Busca em tempo real por título, filtros rápidos por categoria (*Todos, Receitas, Exames, Laudos*), grid de 3 colunas com visualizador de anexos e atalho direto para download do relatório médico em PDF.
- **Equipe de Cuidados & Perfil:** Split-grid de 2 colunas distribuindo 7/12 para Paciente + Cuidadores e 5/12 para Minha Conta + Configurações e PWA.

### ⚡ Sincronização Multi-Dispositivo em Tempo Real (Supabase Realtime)
- **Publicação Postgres Ativada:** `ALTER PUBLICATION supabase_realtime` configurada nas tabelas `Medication`, `MedicationHistory`, `Appointment`, `Document` e `Patient`.
- **Arquitetura Híbrida de Tempo Real (`useRealtimeSync`):**
  - *WebSockets Instantâneo:* Clientes recebem notificações de alteração de dados (CDC) via Supabase Realtime em menos de 100ms.
  - *Refetch ao Focar/Destravar:* Atualização automática no evento `visibilitychange` e `focus` da janela.
  - *Fallback de Polling Silencioso:* Checagem a cada 10 segundos quando a janela estiver visível.
- **Telas Integradas em Tempo Real:**
  - *Agenda & Medicamentos:* Check-in de remédios e inclusão/edição de medicamentos refletem instantaneamente em todos os celulares e computadores da família.
  - *Consultas & Exames:* Atualização imediata de agendamentos.
  - *Prontuário:* Sincronização de novos documentos e laudos.
  - *Equipe de Cuidados:* Sincronização em tempo real de novos cuidadores convidados e cargos.

### 🏗️ Arquitetura Limpa, Testes Rigorosos & Motor de Cron
- **Padrão Strict Clean Architecture (R-U-R):** Interfaces ➔ Repositories ➔ UseCases ➔ Routers.
- **Normalização de Frequências (Inglês) & Blindagem de Fuso:**
  - O `CronUseCase` normaliza e padroniza todas as variações em português e legadas para chaves oficiais em inglês (`daily`, `single`, `manual`, `weekly`, `monthly`, `4h`, `6h`, `8h`, `12h`).
  - Resolução resiliente dos horários de doses utilizando `med.times` ou calculando as doses do dia a partir de `startTime` e do intervalo de horas.
  - Blindagem contra recuo de fuso horário UTC em datas de início (`extractCalendarDate`), garantindo que medicamentos cadastrados para o dia de hoje (incluindo Dose Única) disparem imediatamente.
- **Suíte de Testes Automatizados da API (`api/src/usecases/cron.usecase.test.ts`):**
  - 7 testes unitários com o Node/TSX test runner cobrindo normalização, extração de data neutra a fuso, cálculo de horários, disparo no minuto 0, insistência/tolerância de atraso, cancelamento após check-in e segurança de `CRON_SECRET`.
- **Diretrizes Rigorosas de Testes (Filosofia da Fonte da Verdade):**
  - Diretrizes oficiais do Notion integradas a [`.specify/memory/constitution.md`](file:///home/beth/Documentos/MWT/agendaMed/.specify/memory/constitution.md), [`AGENTS.md`](file:///home/beth/Documentos/MWT/agendaMed/AGENTS.md) e [`GEMINI.md`](file:///home/beth/Documentos/MWT/agendaMed/GEMINI.md).
  - O teste é o contrato inviolável e nunca deve ser alterado para contornar falhas de código.
- **Cron Engine Desacoplado & Aliases:**
  - `ICronRepository` e `CronRepository` encapsulando as consultas ao Prisma ORM.
  - `ICronUseCase` e `CronUseCase` centralizando a regra de fuso horário `America/Fortaleza`.
  - `CronRouter` suportando tanto `/api/cron/check-medications` quanto `/api/cron/process-schedules`.
- **Alertas Escaláveis e Insistentes:**
  - *Minuto 0:* Notificação pontual de dose.
  - *Minutos 1 a 4:* Lembretes de insistência com contagem de atraso.
  - *Minuto 5 a 30:* `🚨 ALERTA DE SEGURANÇA 🚨` avisando sobre o atraso crítico.
  - *Cancelamento Automático:* Para no exato segundo em que qualquer familiar/cuidador confirmar a dose no app.

### 🚀 Infraestrutura & Nuvem (Custo $0,00/mês)
- **Frontend (Vercel):** Hospedado no domínio `agendamed.mwtechnology.com.br` com CDN global e PWA Service Worker atualizado.
- **Backend (Google Cloud Run):** Container Docker escalável operando no *Always Free Tier* do Google Cloud (`us-central1`), com tempo de resposta em milissegundos e SSL nativo.
- **Disparador Automático (Google Cloud Scheduler):** Job rodando a cada 1 minuto (`* * * * *`) no fuso `America/Fortaleza`.
- **Banco de Dados & Storage (Supabase):** PostgreSQL relacional com tipagem Prisma e bucket seguro para fotos de receitas e documentos.
- **Esteira de CI/CD (GitHub Actions):** Validação contínua com Typecheck, Lint e **testes automatizados obrigatórios do Frontend (Vitest) e da API (TSX Test Runner)** antes de qualquer build.

### 📄 Relatório Médico Inteligente em PDF (Adesão & Histórico)
- **Endpoint Dedicado na API:** `GET /api/patients/:id/report-data` com cálculo do índice de adesão (%), contagem de doses previstas vs. tomadas e histórico clínico.
- **Gerador (`jsPDF` + `jspdf-autotable`):** Exportação em folha A4 com cabeçalho oficial do AgendaMed, estatísticas, tabelas clínicas e espaço para anotações/carimbo médico.
- **Modal Responsivo (`MedicalReportModal.tsx`):** Seleção de períodos de 7, 15, 30 e 60 dias.

### 📱 Aplicativo Nativo (React Native / Expo — Branch `feat/mobile-app`)
- **Design System V2 (Light/Dark) e Navegação Segura:** Splash, Onboarding, Login/Cadastro, Setup de Paciente e `FloatingPillNav` com `SafeArea` (sem sobreposição da barra nativa do sistema).
- **Agenda de Medicamentos (`AgendaScreen.tsx`):** CRUD completo (`POST`, `PUT`, `DELETE`) com confirmação via `FeedbackModal`, carrossel horizontal de frequência (incluindo `sos`), horários manuais, máscara `HH:MM` e upload de foto via câmera/galeria (`POST /api/upload?purpose=photo`).
- **Consultas (`AppointmentsScreen.tsx`):** CRUD completo com data no padrão brasileiro (`DD/MM/AAAA`), seletor de calendário nativo (`DateTimePicker`), máscara `HH:MM`, local, observações de preparo e toggle de alertas intensivos.
- **Prontuário / Cofre (`VaultScreen.tsx`):** Upload via câmera, galeria ou seletor de PDF/imagem (`POST /api/upload?purpose=document` + `POST /api/documents`), categorias (`recipe`, `exam`, `report`), calendário nativo, respeito ao bloqueio do plano gratuito e exclusão com confirmação.
- **Perfil Completo (`ProfileScreen.tsx`):** Edição de dados do usuário e paciente, gestão da equipe de cuidadores (convite com link direto `/convite?token=...` e remoção restrita a `ADMIN`), visualização de plano/uso de armazenamento, modo claro/escuro, configurações de alertas, **Relatório Médico em PDF nativo (`expo-print` + `expo-sharing`)** e exclusão de conta (LGPD).
- **Notificações Nativas Locais (`notifications.ts`):** Canal Android `agendamed-reminders`, agendamento automático diário de doses (ignorando `sos`) e alertas de consultas futuras (com reforços `2h` e `30min` antes quando `intensiveAlerts` ativo), botão de ativação/teste no Perfil e limpeza automática no logout.
- **Cliente HTTP Blindado (`api.ts`):** Envio condicional de `Content-Type: application/json` apenas quando há `body` (evitando `400 Bad Request` no Fastify em `DELETE`), upload multipart via `XMLHttpRequest` dedicado com sanitização de nome de arquivo (evitando falhas de rede no Android) e extração amigável de erros Zod/HTTP em português.
- **Documentação Técnica de Continuidade:** Guia completo em [`mobile/docs/HANDOVER.md`](file:///home/mwtechnology/Documentos/MWT/agendaMed/mobile/docs/HANDOVER.md).

---

## 2. Em que "pé" estamos (Situação Atual) 📍
- **Web & API (`main` e `staging`):** 100% em produção, homologado em Mobile, Desktop e Tablet, com RLS habilitado em todas as 11 tabelas do Supabase e infraestrutura de custo zero no Google Cloud Run + Cloud Scheduler + Vercel.
- **Aplicativo Nativo (`feat/mobile-app`, `staging` e `main` sincronizadas):** v1.0.0 (`versionCode 2`, `.aab` de `13.4 MB`, SDK 36) **enviada para revisão no Teste Fechado da Google Play Store** (`br.com.moduloweb.agendamed`), com formulário de feedback beta (`https://forms.gle/nTRMytJgSpmp4Xso7`), Login com Google Android, notificações locais, exclusão LGPD e PDF nativo.

---

## 3. O que ainda podemos evoluir (Futuras Melhorias) 🚀
- [x] **Mobile & Web — Exclusão de conta pelo próprio usuário (LGPD):** implementado (`DELETE /api/users/me`, testes unitários em `user.deleteOwnAccount.test.ts` e botão **Excluir Minha Conta** com modal de confirmação no Perfil do App Mobile e do Frontend Web).
- [ ] **Mobile — Política de Privacidade e Termos de Uso:** páginas e links implementados (mesclado de `feat/mobile-privacidade-termos`). Canal oficial atual confirmado: `contato.moduloweb@gmail.com`. Pendentes revisão do conteúdo e validação das URLs no domínio de produção após o deploy do frontend.
- [x] **Mobile — Configuração de Build (`mobile/eas.json`):** perfis `development`, `preview` (`.apk` staging) e `production` (`.aab` produção) criados.
- [ ] **Mobile — Fluxo de upgrade de plano, visualização/compartilhamento de PDFs e testes unitários.**
- [ ] Implementação de gráficos visuais (ApexCharts/Recharts) no relatório médico web.
- [ ] Envio de alertas de estoque baixo de medicamentos via Notificação Push.
