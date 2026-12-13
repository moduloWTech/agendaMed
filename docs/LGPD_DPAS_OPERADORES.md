# DPAs e Termos de Processamento de Dados — Operadores (AgendaMed)

**Controladora:** MW Technology  
**Projeto:** AgendaMed  
**Base legal:** Lei nº 13.709/2018 (LGPD, Arts. 33 e 39) e Resolução CD/ANPD nº 19/2024  
**Data de registro:** 12 de dezembro de 2026

Este documento centraliza os links oficiais e o escopo dos **Data Processing Agreements (DPAs)** / Termos de Processamento de Dados dos operadores de infraestrutura e pagamento utilizados pelo AgendaMed.

---

## 1. Operadores Contratados

| Operador | Serviço utilizado no AgendaMed | Localização dos servidores | Salvaguarda (Art. 33 / Res. ANPD nº 19/2024) | Link oficial do DPA / Termos |
| :--- | :--- | :--- | :--- | :--- |
| **Supabase, Inc.** | Banco de dados PostgreSQL + Storage de documentos médicos (staging `aws-0-us-east-2` e produção `aws-1-us-east-2`) | Estados Unidos (AWS `us-east-2`) | DPA + Standard Contractual Clauses (SCCs) + SOC 2 Type II | https://supabase.com/legal/dpa |
| **Google Cloud Platform (Google LLC)** | Hospedagem da API (Cloud Run `us-central1`), Cloud Scheduler e autenticação Google OAuth | Estados Unidos (`us-central1`) | Cloud Data Processing Addendum (CDPA) + SCCs + ISO 27001 / SOC 2 | https://cloud.google.com/terms/data-processing-addendum |
| **Vercel Inc.** | Hospedagem do frontend Web/PWA (`agendamed.mwtechnology.com.br` e previews) | Rede Global Edge / Estados Unidos | Vercel DPA + SCCs + SOC 2 Type II | https://vercel.com/legal/dpa |
| **Mercado Pago (MercadoLibre)** | Processamento de pagamentos e assinaturas do plano Família | Brasil / América Latina | Declaração de Privacidade e Termos de Processamento de Dados (LGPD) | https://www.mercadopago.com.br/privacidade |

---

## 2. Observações Operacionais

- **Arquivamento:** manter este arquivo atualizado sempre que um novo provedor que processe dados pessoais ou sensíveis for adicionado à arquitetura do AgendaMed.
- **Revisão periódica:** verificar anualmente se houve alteração nos DPAs ou na região de hospedagem dos operadores listados acima.
- **Isolamento adicional aplicado pela MW Technology:** mesmo com os DPAs ativos, a aplicação aplica HTTPS/TLS em trânsito, hash `bcrypt` para senhas, isolamento multi-tenant na API, **Row Level Security (RLS)** em todas as tabelas do Supabase e trilha de auditoria (`AuditLog`) sem armazenamento de conteúdo médico sensível.
