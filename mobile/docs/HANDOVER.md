# AgendaMed Mobile — Documentação de Arquitetura e Handover

Este documento descreve o estado atual do aplicativo nativo **AgendaMed** (`mobile/`), como ele foi construído, quais decisões técnicas e armadilhas já foram resolvidas e o que falta implementar para publicação nas lojas (**Google Play** e **App Store**). Ele foi escrito para permitir que qualquer desenvolvedor ou agente de IA continue o trabalho exatamente de onde parou.

---

## 1. Estado Atual do Repositório

- **Migração de domínio oficial (`agendamed.mwtechnology.com.br`):** CORS (`api/src/app.ts`), `LegalLinks.tsx` (mobile), `seed_demo_data.ts` e documentação atualizados para `https://agendamed.mwtechnology.com.br` (preservando package Android `br.com.moduloweb.agendamed`). Pendente gerar novo `.aab` para refletir `LegalLinks.tsx` + LGPD Fases 1 e 2 na Play Store.
- **Adequação LGPD — Fase 3 (Auditoria, Segurança e Textos Legais):** implementada tabela `AuditLog` (`20261212220000_add_audit_log`, aplicada em `staging` e `production` com RLS ativo), serviço não-bloqueante `recordAuditLog` (56/56 testes na API), textos legais `/privacidade` e `/termos` atualizados para `v2026-12` (Arts. 5º, 7º, 11, 15, 16, 18, 33, 41, 46 e 48 + Resoluções ANPD nº 2/2022, 15/2024, 18/2024 e 19/2024) e rascunhos técnicos de `docs/LGPD_ROPA.md` e `docs/LGPD_RIPD.md`.
- **Adequação LGPD — Fase 2 (Direitos do Titular — Art. 18):** implementada a rota `GET /api/users/me/export` (`AgendaMed-LGPD-Export-v1`, com isolamento multi-tenant e sem `passwordHash`), botão **Exportar Meus Dados (LGPD)** e status da versão de consentimento no Perfil Web e Mobile, além da auditoria de `deleteOwnAccount`. Validada com 54/54 testes na API, 40/40 testes + build no Frontend e `tsc --noEmit` limpo no Mobile.
- **Adequação LGPD — Fase 1 (Consentimento Explícito e Rastreável):** implementada na API (`20261212195500_add_lgpd_consent_fields` aplicada em `staging` e `production`, exigência de aceite em `/api/auth/register` e `/api/auth/accept-invite`, rota `POST /api/users/me/consent`), no Web (`LgpdConsentCheckbox.tsx` e `LgpdConsentModal.tsx`) e no Mobile (`AuthScreen.tsx` + `LgpdConsentModal.tsx`). Validada com 52/52 testes na API, 40/40 testes + build no Frontend e `tsc --noEmit` limpo no Mobile.
- **Landing Page Pública do Programa Beta (`/beta`):** implementada no `frontend/` (`BetaLandingScreen.tsx`, `betaLinks.ts` e rota pública em `main.tsx` sem exigência de login). Inclui Hero vibrante com mockup fictício e foto acolhedora, cabeçalho fixo com botão *Quero participar*, 6 benefícios, seção de cuidado em família, instruções em 2 passos com alerta destacado sobre o uso da mesma conta Google, orientações dos 15 dias, FAQ e rodapé institucional. Validada com 40/40 testes unitários e `npm run build` limpo.
- **Bônus no Android:** o Perfil exibe os dias restantes do teste do plano Família e consulta o status ao abrir, voltar ao app ou abrir os detalhes. Após o vencimento, o administrador recebe orientação em texto para assinar na web com a mesma conta. Pendente de validação em aparelho e publicação no próximo AAB.
- **Adesão durante o bônus:** a página web de staging oferece o checkout ao administrador durante o teste. A primeira tentativa retornou HTTP 502. O diagnóstico do Mercado Pago foi implementado na API e ainda precisa ser publicado antes de repetir o teste. Os avisos por e-mail continuam planejados.

- **Digitação de horários:** medicamentos e consultas usam campos separados para hora e minutos. Ao digitar dois dígitos válidos, o foco passa aos minutos. Se o usuário deixar os minutos vazios, o formulário salva com `00`. O formato enviado à API continua `HH:mm`. Validar a troca de foco no teclado Android antes de publicar o próximo AAB.

- **Restauração de sessão:** o Android chama `GET /api/auth/me` ao reabrir. A API respondia HTTP 404 na versão publicada e o app descartava o token. A rota foi implementada no backend. Após a publicação, validar reabertura a frio e entrega de um lembrete usando o AAB atual.

- **Branch ativa:** `feat/mobile-app`
- **Último commit enviado:** `217eb2a` (`feat(mobile): add local notifications and fix DELETE/startDate API requests`)
- **Backend conectado em desenvolvimento:** ambiente de staging via `mobile/.env` (arquivo ignorado no `.gitignore` — **nunca commitar**).
  - Variáveis esperadas em `mobile/.env`:
    - `EXPO_PUBLIC_API_URL=https://agendamed-staging-836598383155.us-central1.run.app`
    - `EXPO_PUBLIC_BILLING_ENABLED=true`
    - `EXPO_PUBLIC_GOOGLE_CLIENT_ID=...` (quando usado no OAuth Google)
- **Branches `main` e `staging`:** estáveis no backend/web, com RLS habilitado em todas as 11 tabelas do Supabase em ambos os ambientes.

### Bônus do plano Família

- A API concede 15 dias às novas famílias inscritas no faturamento. Durante o bônus, o Android recebe o plano `FAMILY` pelo endpoint de status. Após o vencimento, o plano volta a `FREE` se não houver período pago vigente.
- O fluxo foi testado pelas rotas da API em um esquema temporário de staging. A API suspendeu o acesso do cuidador e restaurou o mesmo vínculo após a simulação de validade paga.
- A migração e a API foram publicadas em staging e produção. A contagem do bônus foi implementada apenas no perfil web. A tela Android atual mostra o status do plano sem exibir o prazo. A validação no AAB e o tratamento de lembretes locais já agendados ainda estão pendentes.

---

## 2. Diretrizes Obrigatórias do Projeto (`AGENTS.md`)

Qualquer agente que continuar este projeto **DEVE** seguir estritamente:

1. **Nunca fazer `git commit` ou `git push` automaticamente:** sempre implementar, validar (`npx tsc --noEmit` e `expo export`), apresentar o resumo das alterações e **pedir autorização explícita** ao usuário antes de executar comandos Git.
2. **Proibido usar `alert()` / `Alert.alert()` nativo:** todas as confirmações, avisos e erros devem usar o componente `FeedbackModal` (`mobile/src/components/ui/FeedbackModal.tsx`) ou caixas de erro inline no formulário.
3. **Mensagens de erro claras em português:** nunca exibir status HTTP crus (`"Bad Request"`) ou JSON bruto de validação do Zod na interface.
4. **Permissões administrativas:** ações como remover cuidadores da equipe ou alterar configurações administrativas devem ser restritas a `user?.role === 'ADMIN'`.
5. **Preservação do funcionamento existente:** não quebrar fluxos, permissões ou layouts já homologados.

---

## 3. Stack e Arquitetura

- **Framework:** Expo (`~58.1.1`) + React Native (`0.88.1`) + React (`19.3.0`) + TypeScript (`~6.0.3`)
- **Navegação:** Roteamento leve controlado por estado em `mobile/App.tsx` com barra inferior flutuante (`FloatingPillNav`) respeitando `SafeAreaProvider` / `useSafeAreaInsets`.
- **Estado Global e Sessão:** `mobile/src/contexts/AuthContext.tsx`
  - Persistência de token JWT via `expo-secure-store` (`mobile/src/services/api.ts`).
  - Flag de onboarding via `@react-native-async-storage/async-storage`.
  - Tema dinâmico claro/escuro (`theme`) baseado nas preferências do usuário (`darkMode`) com paleta definida em `mobile/src/theme/tokens.ts` (Design System V2).
- **Principais Bibliotecas Nativas:**
  - `expo-notifications`: lembretes locais agendados (doses e consultas).
  - `expo-image-picker`: câmera e galeria para fotos de medicamentos e documentos.
  - `expo-document-picker`: seleção de PDFs e imagens no Prontuário.
  - `@react-native-community/datetimepicker`: calendário nativo para seleção de datas no padrão brasileiro (`DD/MM/AAAA`).
  - `lucide-react-native`: ícones vetoriais.

---

## 4. Mapa de Arquivos e O Que Já Foi Feito

```text
mobile/
├── App.tsx                                   # Roteador principal, Splash, Onboarding, Auth, PatientSetup, Tabs e permissão de notificações
├── app.json                                  # Configuração Expo (bundleIdentifier, package, plugins nativos e permissões)
├── package.json                              # Dependências e scripts Expo
└── src/
    ├── components/
    │   ├── layout/FloatingPillNav.tsx        # Menu inferior flutuante com safe-area (não sobrepõe barra do sistema Android)
    │   └── ui/FeedbackModal.tsx              # Modal padrão para confirmações, alertas, sucessos e erros
    ├── contexts/
    │   └── AuthContext.tsx                   # Autenticação, paciente ativo, billingStatus, tema, preferências e logout
    ├── screens/
    │   ├── SplashScreen.tsx                  # Tela inicial de carregamento
    │   ├── OnboardingScreen.tsx              # Apresentação inicial (exibida uma vez via AsyncStorage)
    │   ├── AuthScreen.tsx                    # Login e cadastro
    │   ├── PatientSetupScreen.tsx            # Cadastro inicial do paciente quando a conta ainda não tem um ativo
    │   ├── AgendaScreen.tsx                  # CRUD completo de medicamentos + doses + foto + sync de notificações
    │   ├── AppointmentsScreen.tsx            # CRUD completo de consultas + calendário nativo + sync de notificações
    │   ├── VaultScreen.tsx                   # Prontuário/Cofre: listagem, upload (câmera/galeria/PDF) e exclusão
    │   └── ProfileScreen.tsx                 # Perfil completo: dados do usuário, paciente, equipe, plano, alertas e notificações
    ├── services/
    │   ├── api.ts                            # Cliente HTTP com Bearer token, eventos de billing e parser amigável de erros
    │   └── notifications.ts                  # Canal Android, permissões, agendamento diário de doses e lembretes de consultas
    └── theme/
        └── tokens.ts                         # Paleta de cores Light/Dark (Design System V2)
```

### Funcionalidades já implementadas e validadas

1. **Autenticação e Onboarding**
   - Fluxo completo de Splash → Onboarding → Login/Cadastro → Setup de Paciente → App principal.
   - Logout limpa o token no `SecureStore` e cancela todas as notificações locais agendadas.
2. **Agenda de Medicamentos (`AgendaScreen.tsx`)**
   - Navegação por dia/semana, marcação de doses tomadas e histórico diário.
   - Criação (`POST /api/medications`), edição (`PUT /api/medications/:id`) e exclusão (`DELETE /api/medications/:id`) com confirmação via `FeedbackModal`.
   - Carrossel horizontal de frequência (`daily`, `sos`, `4h`, `6h`, `8h`, `12h`, `weekly`, `monthly`, `single`, `manual`), horários manuais e máscara `HH:MM`.
   - Upload de foto via câmera/galeria (`POST /api/upload?purpose=photo`) com miniatura nos cards.
3. **Consultas (`AppointmentsScreen.tsx`)**
   - Listagem, criação (`POST /api/appointments`), edição (`PUT /api/appointments/:id`) e exclusão (`DELETE /api/appointments/:id`) com `FeedbackModal`.
   - Campo de data no padrão brasileiro `DD/MM/AAAA` (vazio por padrão na criação) com botão de calendário nativo (`DateTimePicker`).
   - Máscara `HH:MM`, local, observações de preparo (`notes`) e toggle de `intensiveAlerts`.
4. **Prontuário / Cofre (`VaultScreen.tsx`)**
   - Respeita bloqueio do plano gratuito (`vaultLocked`).
   - Upload de documentos via câmera, galeria ou seletor de arquivos PDF/imagem (`POST /api/upload?purpose=document` + `POST /api/documents`).
   - Categorias (`recipe`, `exam`, `report`), data em `DD/MM/AAAA` com calendário nativo e exclusão (`DELETE /api/documents/:id`).
5. **Perfil e Configurações (`ProfileScreen.tsx`)**
   - Edição dos dados do usuário e do nome do paciente ativo.
   - Gestão da equipe de cuidadores (convite com link compartilhável e remoção restrita a `ADMIN`).
   - Visualização do plano atual / uso de armazenamento e alternância de modo claro/escuro.
   - **Relatório Médico em PDF nativo (`medicalReportPdf.ts`):** seleção de período (`7d`, `15d`, `30d`, `60d`), consumo de `GET /api/patients/:id/report-data`, geração do PDF A4 via `expo-print` e compartilhamento/salvamento nativo (incluindo WhatsApp) via `expo-sharing`.
   - Modal **Configurações de Alertas** com `defaultIntensiveAlerts`, `defaultAlertAdvance` (`1h`..`24h`), status das notificações no aparelho e botões **Ativar** / **Testar**.
6. **Notificações Nativas Locais (`notifications.ts`)**
   - Canal Android `agendamed-reminders` (`Lembretes de Saúde`).
   - Sincronização automática de lembretes diários de medicamentos (ignorando `sos`) e lembretes por data/hora de consultas futuras (com alertas extras `2h` e `30min` antes quando `intensiveAlerts` está ativo).

---

## 5. Contratos da API e Armadilhas Conhecidas (Gotchas)

Conhecer esses pontos evita regressões:

- **`Content-Type` em requisições `DELETE`:** o Fastify rejeita `Content-Type: application/json` quando o `body` está vazio (`400 Bad Request`). Em `api.ts`, só enviar `Content-Type: application/json` quando `options.body !== undefined && options.body !== null && !isFormData`.
- **Validação Zod em `POST`/`PUT /api/medications`:**
  - `startDate` **deve** ser ISO datetime completo (ex.: `${YYYY-MM-DD}T12:00:00.000Z`), nunca apenas `YYYY-MM-DD`.
  - `dosage`, `instructions` e `startTime` (`min(4)`) são obrigatórios; para medicamentos `sos`, usar `startTime: '--:--'` e uma instrução padrão caso o campo esteja em branco.
- **`KeyboardAvoidingView` em modais Android:** não usar `behavior="height"` em modais bottom-sheet com `flex: 1` no Android (colapsa a altura do modal). Usar `behavior={Platform.OS === 'ios' ? 'padding' : undefined}` combinado com `ScrollView` (`keyboardShouldPersistTaps="handled"`).
- **Expo SDK 58 / RN 0.88 TypeScript:** `StyleSheet.absoluteFillObject` foi removido das tipagens; usar `{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }` ou `StyleSheet.absoluteFill`.
- **Login com Google no Android nativo:** usar `Google.useAuthRequest` (PKCE, nunca `useIdTokenAuthRequest`), `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` em `eas.json` com `Ativar esquema de URI personalizado` habilitado no Google Cloud Console, e o scheme reverso (`com.googleusercontent.apps.<id>`) registrado em `app.json`.
- **Convite de cuidador no Mobile (`ProfileScreen.tsx`):** extrair a URL limpa `/convite?token=...` quando a API retornar um link `wa.me/...` antes de compartilhar via `Share.share`.
- **Uploads multipart no Android (`api.upload`):** usar `XMLHttpRequest` dedicado (sem setar `Content-Type` manualmente) e sanitizar o nome do arquivo (`[^a-zA-Z0-9._-]`) para evitar `Network request failed` do `fetch` no OkHttp Android.
- **Erros Zod/HTTP no `api.ts`:** o cliente já filtra status genéricos (`"Bad Request"`, etc.) e faz parse de arrays JSON do Zod para exibir mensagens legíveis em português.

---

## 6. Como Validar Alterações

Antes de propor qualquer commit, execute em `mobile/`:

```bash
# 1. Verificação estática de TypeScript
cd mobile && npx tsc --noEmit

# 2. Verificação de bundle Hermes/Android (em ambientes sandbox, definir HOME=/tmp)
cd mobile && EXPO_NO_TELEMETRY=1 HOME=/tmp npx expo export --platform android --output-dir /tmp/agendamed-expo-check && rm -rf /tmp/agendamed-expo-check
```

---

## 7. O Que Falta Fazer (Roadmap Priorizado)

### Prioridade 1 — Obrigatório para aprovação nas lojas (Google Play & App Store)
1. **Exclusão de conta pelo próprio usuário (LGPD):** *(Concluído na branch `feat/mobile-account-deletion`)*
   - Endpoint `DELETE /api/users/me` (`UserUseCase.deleteOwnAccount`) com transferência segura de posse do tenant quando há outros membros, remoção de `pushSubscriptions`, anonimização LGPD e exclusão física quando possível.
   - Cobertura de testes unitários em `api/src/usecases/user.deleteOwnAccount.test.ts` (3 cenários críticos, 46/46 testes da API passando).
   - Botão **Excluir Minha Conta** na `ProfileScreen.tsx` (tanto no App Mobile quanto no Frontend Web) com modal de confirmação irreversível, limpeza de sessão e cancelamento de notificações locais.
2. **Política de Privacidade e Termos de Uso:**
   - Implementado no worktree da feature. O frontend serve `/privacidade` e `/termos` sem autenticação. O Login/Cadastro e o modal Privacidade & LGPD do Perfil abrem os documentos via `expo-web-browser`.
   - Canal oficial atual confirmado: `contato.moduloweb@gmail.com`.
   - Antes da publicação, revisar os textos e validar as páginas no domínio de produção após o deploy do frontend.
3. **Configuração de Build EAS (`mobile/eas.json`):** *(Concluído)*
   - Criado `mobile/eas.json` com perfis `development`, `preview` (`.apk` apontando para staging) e `production` (`.aab` com `autoIncrement` apontando para produção).

### Prioridade 2 — Paridade de Produto e Qualidade
4. **Fluxo de Assinatura / Upgrade de Plano:**
   - Definir e implementar o fluxo de upgrade do plano `FREE` para `FAMILY` (ou direcionamento seguro para gerenciamento da assinatura, respeitando as regras de pagamento das lojas).
5. **Visualização e compartilhamento de documentos no Prontuário (`VaultScreen.tsx`):**
   - Validar abertura fluida de PDFs e imagens em tela cheia e opção de compartilhar/salvar o arquivo.
6. **Testes automatizados em `mobile/`:**
   - Configurar Jest/Vitest no pacote `mobile/` para cobrir `api.ts` (headers, tratamento de erros, billing), cálculo de horários de doses e formatação de datas (`DD/MM/AAAA` ↔ `YYYY-MM-DD`).

### Prioridade 3 — Lançamento
7. **Homologação em dispositivos físicos (Android e iOS):**
   - Testar notificações em background, câmera/galeria, upload de PDF e layout em diferentes tamanhos de tela.
8. **Publicação na Google Play Store:** *(Em andamento — v1.0.0 enviada para revisão em 08/12/2026)*
   - Build `.aab` (`versionCode 2`, `13.4 MB`, SDK 36) enviado no **Teste Fechado (Alpha)** do Google Play Console (`br.com.moduloweb.agendamed`).
   - Formulário de feedback beta ativo: `https://forms.gle/nTRMytJgSpmp4Xso7`.
   - Próximo passo: concluir 14 dias de Teste Fechado com 12+ testadores e solicitar acesso à Produção.
