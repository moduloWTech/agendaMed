# AgendaMed API — Documentação Técnica de Integração

Backend REST do **AgendaMed**, construído em **Node.js + TypeScript + Fastify + Prisma ORM (PostgreSQL/Supabase) + Zod**, seguindo **Clean Architecture (Interfaces → Repositories → UseCases → Routers)**.

Este documento serve como contrato de integração para o **Frontend Web (`frontend/`)**, **App Mobile (`mobile/`)** e **outros agentes de IA**.

---

## 1. Regras Globais de Integração

### Autenticação e Multi-Tenant
- Todas as rotas protegidas exigem o cabeçalho:
  ```http
  Authorization: Bearer <accessToken>
  ```
- O `tenantId`, `userId` e `role` (`ADMIN` | `CARE_GIVER`) são extraídos automaticamente do JWT no `authMiddleware`. Um usuário nunca pode acessar ou alterar dados de outro `tenantId`.

### Cabeçalhos HTTP (Armadilha Importante do Fastify)
- **Requisições com JSON (`POST`, `PUT`, `PATCH`):** enviar `Content-Type: application/json`.
- **Requisições sem corpo (`GET`, `DELETE`):** **NÃO enviar** `Content-Type: application/json`. O Fastify rejeita `Content-Type: application/json` com corpo vazio retornando `400 Bad Request` (`FST_ERR_CTP_EMPTY_JSON_BODY`).
- **Uploads (`POST /api/upload`):** enviar `multipart/form-data` (campo `file`). Não definir `Content-Type` manualmente no `fetch` para que o boundary seja gerado automaticamente.

### Padrão de Respostas de Erro
A API retorna JSON no formato:
```json
{
  "error": "Mensagem descritiva do erro em português",
  "code": "CODIGO_OPCIONAL"
}
```
- **Erros de validação (Zod):** retornam `400` com `error` contendo a mensagem (ou array JSON de issues do Zod). Clientes devem extrair mensagens legíveis em português e nunca exibir `"Bad Request"` ou JSON cru ao usuário.
- **Erros de plano/assinatura (Billing):** retornam `402` ou `403` com `code`:
  - `PLAN_REQUIRED`: recurso exclusivo do plano pago (ex.: Cofre de Documentos, múltiplos pacientes, equipe).
  - `BILLING_ACCESS_SUSPENDED`: assinatura expirada/suspensa.
- **Códigos HTTP comuns:** `200` (OK), `201` (Criado), `204` (Sem conteúdo / excluído), `400` (Dados inválidos), `401` (Não autenticado / sessão inválida), `403` (Sem permissão / restrição de plano), `404` (Recurso não encontrado), `409` (Conflito / registro duplicado).

---

## 2. Endpoints da API

### 2.1 Autenticação (`/api/auth` & Sistema)

| Método | Rota | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/system/setup-status` | Pública | Verifica status inicial do sistema. |
| `POST` | `/api/auth/register` | Pública | Cria conta `ADMIN` + `Tenant` da família. |
| `POST` | `/api/auth/login` | Pública | Autentica por e-mail/telefone + senha e retorna `{ accessToken, token, user }`. |
| `POST` | `/api/auth/google` | Pública | Login/cadastro via token OAuth do Google. |
| `POST` | `/api/auth/accept-invite` | Pública | Ativa conta de cuidador convidado definindo senha. |

- **Retorno de sucesso (`200`/`201`):** `{ accessToken, token, user: { id, name, email, phoneWhats, role, tenantId, darkMode, defaultIntensiveAlerts, defaultAlertAdvance } }`.
- **Erros comuns:** `400` (dados inválidos), `401` (credenciais inválidas), `409` (e-mail ou telefone já cadastrado).

---

### 2.2 Usuários, Equipe & Exclusão de Conta LGPD (`/api/users`)

| Método | Rota | Auth / Cargo | Descrição |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/users` | Pública | Criação direta de usuário (setup/webhook). |
| `POST` | `/api/users/invite` | Bearer (`ADMIN`) | Convida cuidador para um paciente (`{ name, phoneWhats, patientId, patientName }`). |
| `GET` | `/api/users/family/:patientId` | Bearer | Lista cuidadores vinculados ao paciente do mesmo tenant. |
| `GET` | `/api/users/:id` | Bearer | Busca dados de um usuário do mesmo tenant. |
| `PUT` | `/api/users/:id` | Bearer | Atualiza dados do usuário (`name`, `email`, `phoneWhats`). |
| `PATCH` | `/api/users/:id/preferences` | Bearer (próprio `id`) | Atualiza preferências (`darkMode`, `defaultIntensiveAlerts`, `defaultAlertAdvance`, `syncGoogle`). |
| `PATCH` | `/api/users/:id/role` | Bearer (`ADMIN`) | Altera cargo (`ADMIN` \| `CARE_GIVER`) de um membro da equipe. |
| `DELETE` | `/api/users/me` | Bearer | **Exclusão da própria conta (LGPD).** |
| `DELETE` | `/api/users/:id` | Bearer (`ADMIN`) | Remove um cuidador da família. |

#### Detalhes de `DELETE /api/users/me` (LGPD)
- **Requisição:** sem corpo (`body` vazio, **sem** `Content-Type: application/json`), apenas `Authorization: Bearer <token>`.
- **Comportamento:**
  1. Se o usuário for `ownerId` do `Tenant` e houver outros membros na família, transfere a posse para outro `ADMIN` (ou promove o primeiro membro restante a `ADMIN`).
  2. Remove todas as `pushSubscriptions` do usuário.
  3. Desvincula o usuário do `Tenant` e dos `Patients` e anonimiza seus dados pessoais (`name: "Conta excluída"`, `email: null`, `passwordHash: null`, `phoneWhats: "deleted_..."`).
  4. Executa exclusão física do registro quando não há chaves estrangeiras de histórico/tenant bloqueando; caso haja, mantém o registro 100% anonimizado e inacessível.
- **Respostas:**
  - `204 No Content`: conta excluída com sucesso (o cliente deve limpar o token local e cancelar notificações agendadas).
  - `401`: `{ "error": "Sessão inválida." }`
  - `404`: `{ "error": "Usuário não encontrado." }`
  - `400`: `{ "error": "Não foi possível excluir a conta." }`

---

### 2.3 Pacientes & Relatório Médico (`/api/patients`)

| Método | Rota | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/patients` | Bearer | Lista pacientes do tenant autenticado. |
| `POST` | `/api/patients` | Bearer | Cria paciente (`{ name, birthDate? }`). `birthDate` aceita `YYYY-MM-DD` ou ISO datetime. |
| `GET` | `/api/patients/:id` | Bearer | Retorna dados de um paciente. |
| `PUT` | `/api/patients/:id` | Bearer | Atualiza paciente (`{ name?, birthDate? }`). |
| `DELETE` | `/api/patients/:id` | Bearer | Remove paciente. |
| `GET` | `/api/patients/:id/report-data` | Bearer | Retorna estatísticas de adesão (%) e histórico clínico para geração de PDF. |

- **Erros comuns:** `400` (data de nascimento inválida, ex.: `1955-02-29`), `403` (`PLAN_REQUIRED` ao exceder limite de pacientes do plano gratuito), `404` (paciente não encontrado).

---

### 2.4 Medicamentos & Histórico de Doses (`/api/medications`)

| Método | Rota | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/patients/:patientId/medications` | Bearer | Lista medicamentos do paciente. |
| `POST` | `/api/medications` | Bearer | Cadastra novo medicamento. |
| `GET` | `/api/medications/:id` | Bearer | Busca detalhes de um medicamento. |
| `PUT` | `/api/medications/:id` | Bearer | Atualiza um medicamento. |
| `DELETE` | `/api/medications/:id` | Bearer | Exclui um medicamento (`204 No Content`). |
| `GET` | `/api/patients/:patientId/medications/history?date=YYYY-MM-DD` | Bearer | Retorna check-ins de doses do dia. |
| `POST` | `/api/medications/history/toggle` | Bearer | Marca/desmarca uma dose como tomada (`{ medicationId, patientId, date, time }`). |

- **Payload esperado em `POST` / `PUT /api/medications`:**
  ```json
  {
    "patientId": "uuid-do-paciente",
    "name": "Losartana",
    "dosage": "50mg",
    "frequency": "daily",
    "startDate": "2026-12-05T12:00:00.000Z",
    "startTime": "08:00",
    "times": ["08:00"],
    "instructions": "Tomar após o café da manhã",
    "photoUrl": "https://... (opcional)"
  }
  ```
- **Regras importantes:**
  - `startDate` **deve** ser ISO datetime completo (`YYYY-MM-DDTHH:mm:ss.sssZ`). Enviar apenas `YYYY-MM-DD` retorna `400 Invalid ISO datetime`.
  - Frequências suportadas: `daily`, `sos`, `4h`, `6h`, `8h`, `12h`, `weekly`, `monthly`, `single`, `manual`.
  - Para `frequency: "sos"`, enviar `startTime: "--:--"` e preencher `instructions` (obrigatório).

---

### 2.5 Consultas (`/api/appointments`)

| Método | Rota | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/patients/:patientId/appointments` | Bearer | Lista consultas do paciente. |
| `POST` | `/api/appointments` | Bearer | Cria consulta. |
| `GET` | `/api/appointments/:id` | Bearer | Busca detalhes de uma consulta. |
| `PUT` | `/api/appointments/:id` | Bearer | Atualiza consulta. |
| `DELETE` | `/api/appointments/:id` | Bearer | Exclui consulta (`204 No Content`). |

- **Payload esperado em `POST` / `PUT /api/appointments`:**
  ```json
  {
    "patientId": "uuid-do-paciente",
    "specialty": "Cardiologia",
    "doctorName": "Dr. Carlos",
    "date": "2026-12-10",
    "time": "14:30",
    "location": "Clínica Central",
    "notes": "Levar exames recentes",
    "intensiveAlerts": true
  }
  ```

---

### 2.6 Uploads & Prontuário / Documentos (`/api/upload` & `/api/documents`)

| Método | Rota | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/upload?purpose=photo\|document` | Bearer | Faz upload `multipart/form-data` (campo `file`) para o Supabase Storage. Retorna `{ fileUrl }`. |
| `GET` | `/api/patients/:patientId/documents` | Bearer | Lista documentos do paciente. |
| `POST` | `/api/documents` | Bearer | Registra documento (`{ title, category, date, fileUrl, patientId }`). |
| `GET` | `/api/documents/:id` | Bearer | Busca um documento. |
| `PUT` | `/api/documents/:id` | Bearer | Atualiza metadados do documento. |
| `DELETE` | `/api/documents/:id` | Bearer | Exclui documento (`204 No Content`). |

- **Categorias de documento (`category`):** `recipe` (Receita), `exam` (Exame), `report` (Laudo/Relatório).
- **Quotas de Billing:** `purpose=photo` não bloqueia fotos gratuitas; `purpose=document` reserva quota de armazenamento atomicamente (retorna `403` / `PLAN_REQUIRED` se bloqueado no plano gratuito).

---

### 2.7 Notificações Push, Cron & Billing

- **`POST /api/push/subscribe`** (Bearer): registra inscrição Web Push do usuário.
- **`GET`/`POST /api/cron/check-medications`** e **`/api/cron/process-schedules`**: executados pelo Google Cloud Scheduler (protegidos por `CRON_SECRET`).
- **`/api/billing/*`**: gestão de planos, status de assinatura e webhook (`POST /api/billing/webhook` com validação de assinatura do Mercado Pago).

---

## 3. Como Rodar e Testar Localmente

```bash
cd api

# 1. Instalar dependências
npm install

# 2. Gerar cliente Prisma
npx prisma generate

# 3. Rodar suíte completa de testes unitários (TSX Test Runner)
npm test

# 4. Iniciar servidor em desenvolvimento
npm run dev
```
