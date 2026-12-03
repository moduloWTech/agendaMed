# AgendaMed

O AgendaMed é uma aplicação web e PWA para organizar o cuidado de pacientes em família. Reúne agenda de medicamentos, confirmação de doses, consultas, documentos médicos, notificações e uma equipe de cuidadores com permissões distintas. A interface tem versões próprias para celular e para desktop/tablet.

## Funcionalidades

- Cadastro de pacientes, medicamentos, horários e consultas.
- Registro de doses administradas e acompanhamento do histórico.
- Convite de cuidadores e gestão de acesso pela pessoa administradora da família.
- Alertas por notificações push, com verificação periódica das doses agendadas.
- Cofre de documentos e geração de relatórios médicos em PDF.
- Instalação como PWA em dispositivos compatíveis.

A integração de assinaturas com Mercado Pago está em desenvolvimento na branch `feat/monetizacao-testes`. Ela adiciona um plano gratuito e o plano Família, mas depende de migração, configuração e publicação para ficar disponível. Regras, variáveis e roteiro de ativação estão em [docs/MONETIZACAO.md](docs/MONETIZACAO.md).

## Arquitetura

```text
Navegador / PWA (React + Vite)
        │ HTTPS
        ▼
API (Node.js + Fastify)
        ├── PostgreSQL via Prisma: usuários, pacientes, cuidados e assinaturas
        ├── Supabase Storage: imagens e documentos
        ├── Web Push: notificações
        └── Mercado Pago: assinaturas, quando habilitadas

Google Cloud Scheduler ──▶ API: verificação periódica dos lembretes
```

O frontend usa React 19, TypeScript, Vite, Tailwind CSS e `vite-plugin-pwa`. A API usa Node.js, TypeScript, Fastify, Zod, Prisma e PostgreSQL. O código da API organiza rotas, casos de uso e repositórios; o Prisma define o esquema e as migrações em `api/prisma/`. A autenticação inclui Google OAuth e controles de acesso por família. O frontend pode ser hospedado na Vercel e a API possui Dockerfile para Google Cloud Run; banco e arquivos usam Supabase na configuração atual.

A cobrança da infraestrutura depende de uso, limites e configuração de cada provedor. Não há garantia de custo mensal zero.

## Estrutura do repositório

| Caminho | Responsabilidade |
| --- | --- |
| `frontend/src/screens/` | Telas da aplicação |
| `frontend/src/components/` | Componentes, formulários e modais |
| `frontend/src/contexts/` e `frontend/src/services/` | Estado de autenticação e comunicação com serviços |
| `api/src/routes/` | Rotas HTTP |
| `api/src/usecases/` e `api/src/repositories/` | Regras de negócio e persistência |
| `api/src/billing/` | Assinaturas, permissões e webhook do Mercado Pago |
| `api/prisma/` | Modelo de dados e migrações |
| `.github/workflows/` | CI e migrações automatizadas |
| `docs/` | Documentação complementar |

## Execução local

Use Node.js 22, npm e um banco PostgreSQL de desenvolvimento. As variáveis de exemplo estão em `api/.env.example` e `frontend/.env.example`. Copie cada arquivo para `.env` na respectiva pasta e substitua os valores de exemplo. Nunca coloque tokens privados em variáveis `VITE_`: elas são incorporadas ao frontend.

Em um terminal, inicie a API:

```bash
cd api
npm ci
cp .env.example .env
# Configure DATABASE_URL, JWT_SECRET, CRON_SECRET e as demais integrações necessárias.
npx prisma migrate deploy
npm run dev
```

A API escuta a porta `3333` por padrão (`PORT` pode alterá-la). A rota `GET /api/health` permite conferir se o servidor respondeu. Execute migrações somente no banco que você pretende alterar; `prisma migrate deploy` aplica as migrações pendentes.

Em outro terminal, inicie o frontend:

```bash
cd frontend
npm ci
cp .env.example .env
# Defina VITE_API_URL=http://localhost:3333 e as chaves públicas necessárias.
npm run dev
```

O Vite informa a URL local no terminal, normalmente `http://localhost:5173`. Se usar outra origem, configure `FRONTEND_URL` na API para permitir as requisições via CORS. Para login Google, notificações push, armazenamento e pagamentos funcionarem, configure também as credenciais correspondentes nos ambientes apropriados. As assinaturas ficam desativadas por padrão.

## Variáveis de ambiente

| API (`api/.env`) | Uso |
| --- | --- |
| `DATABASE_URL` | Conexão PostgreSQL usada pela aplicação e pelo Prisma |
| `JWT_SECRET`, `CRON_SECRET` | Assinatura de sessões e proteção da rotina agendada |
| `FRONTEND_URL` | Origem adicional aceita pelo CORS |
| `GOOGLE_CLIENT_ID` | Login Google |
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | Armazenamento no Supabase |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Notificações web push |
| `BILLING_ENABLED`, `BILLING_ENROLL_NEW_TENANTS`, `BILLING_FRONTEND_URL` | Ativação e retorno da assinatura |
| `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `MP_LIVE_MODE` | Credenciais e modo de pagamento do Mercado Pago |

O frontend usa `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_VAPID_PUBLIC_KEY`, `VITE_GOOGLE_CLIENT_ID` e `VITE_BILLING_ENABLED`. Consulte os arquivos `.env.example` para a lista atual. Mantenha os arquivos `.env` fora do controle de versão.

## Testes e build

```bash
cd api
npm test
npm run build
npx prisma validate
```

```bash
cd frontend
npm test
npm run lint
npm run build
```

O workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) executa validação do Prisma, testes, lint, tipagem e builds. O workflow [`.github/workflows/prisma-migrate.yml`](.github/workflows/prisma-migrate.yml) aplica migrações na `main` quando há mudanças em `api/prisma/`; depende da secret de conexão configurada no GitHub. Publicação de código e ativação de recursos de cobrança devem ser coordenadas com a migração do banco.
