# ROPA — Registro das Operações de Tratamento de Dados Pessoais (AgendaMed)

**Controladora:** MW Technology  
**Canal LGPD / Encarregado (DPO):** `contato.moduloweb@gmail.com`  
**Base normativa:** Lei nº 13.709/2018 (LGPD, Art. 37) e Resolução CD/ANPD nº 2/2022  
**Versão:** `2026-12` *(rascunho técnico para validação jurídica)*

---

## 1. Inventário de Operações de Tratamento

| Operação / Tabela | Dados Tratados | Categoria | Finalidade | Base Legal (LGPD) | Retenção / Eliminação (Arts. 15 e 16) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Cadastro e Autenticação (`User`, `Tenant`)** | Nome, e-mail, telefone/WhatsApp, senha (hash bcrypt), cargo (`ADMIN` / `CARE_GIVER`), timestamps de consentimento | Dado Pessoal | Criar conta, autenticar sessões JWT/Google OAuth e controlar permissões da família | Execução de contrato (Art. 7º, V) e Cumprimento de obrigação legal (Art. 7º, II) | Enquanto a conta estiver ativa; anonimizado ou eliminado em `Perfil → Excluir Minha Conta` |
| **Pacientes (`Patient`)** | Nome do paciente, data de nascimento | Dado Pessoal | Identificar o assistido na rotina da equipe de cuidados | Consentimento específico (Art. 11, I) / Execução de contrato (Art. 7º, V) | Enquanto a conta/família estiver ativa ou até exclusão solicitada pelo titular |
| **Medicamentos e Doses (`Medication`, `MedicationHistory`)** | Nome do medicamento, dosagem, frequência, horários, instruções, foto opcional, registro de dose tomada | **Dado Pessoal Sensível (Saúde — Art. 5º, II)** | Organizar rotina medicamentosa, lembretes e relatório de adesão | Consentimento específico e destacado (Art. 11, I) | Enquanto a conta estiver ativa ou até exclusão/revogação do consentimento |
| **Consultas e Exames (`Appointment`)** | Especialidade, nome do médico, data, horário, local, observações de preparo | **Dado Pessoal Sensível (Saúde — Art. 5º, II)** | Agendar e lembrar consultas e exames médicos | Consentimento específico e destacado (Art. 11, I) | Enquanto a conta estiver ativa ou até exclusão/revogação |
| **Cofre de Documentos (`Document` + Storage)** | Título, categoria (Receita, Exame, Laudo), data e arquivo PDF/imagem | **Dado Pessoal Sensível (Saúde — Art. 5º, II)** | Centralizar receitas, exames e laudos para a família | Consentimento específico e destacado (Art. 11, I) | Enquanto a conta estiver ativa ou até exclusão do documento/conta |
| **Notificações (`PushSubscription`)** | Endpoint push, chaves criptográficas (`p256dh`, `auth`) | Dado Técnico | Enviar lembretes de doses e consultas no dispositivo | Execução de contrato (Art. 7º, V) | Removido imediatamente ao desativar notificações ou excluir a conta |
| **Assinaturas (`BillingAccount`)** | `tenantId`, `reference`, `subscriptionId`, status do plano, datas de bônus/validade | Dado Financeiro / Contratual | Gerenciar plano Gratuito, bônus de 15 dias e assinatura Família | Execução de contrato (Art. 7º, V) e Obrigação legal/fiscal (Art. 7º, II e Art. 16, I) | Prazo legal fiscal aplicável (até 5 anos para registros de pagamento) |
| **Auditoria (`AuditLog`)** | `tenantId`, `userId`, `action`, `resourceType`, `resourceId`, `createdAt` (sem conteúdo médico) | Metadado de Segurança | Rastreabilidade de eventos críticos (consentimento, exportação, exclusão) | Legítimo interesse / Segurança (Art. 7º, IX e Art. 46) | 12 a 24 meses (ou conforme necessidade de auditoria de segurança) |

---

## 2. Operadores e Transferência Internacional (Art. 33 e Res. CD/ANPD nº 19/2024)

| Operador | Papel no AgendaMed | Localização / Transferência | Salvaguarda |
| :--- | :--- | :--- | :--- |
| **Supabase (AWS)** | Banco de dados PostgreSQL + Storage de documentos | EUA (`us-east-2` / `aws-0`, `aws-1`) | DPA + Cláusulas-Padrão Contratuais |
| **Google Cloud Platform** | Hospedagem da API (Cloud Run), Cloud Scheduler e Google OAuth | EUA (`us-central1`) | Google Cloud DPA + Cláusulas-Padrão |
| **Vercel** | Hospedagem do frontend web/PWA | Global Edge / EUA | Vercel DPA + Cláusulas-Padrão |
| **Mercado Pago** | Processamento de pagamentos e assinaturas | Brasil / América Latina | Termos de Processamento de Dados |

---

## 3. Medidas Técnicas de Segurança (Art. 46)

- Criptografia em trânsito via HTTPS/TLS em todas as rotas.
- Senhas armazenadas exclusivamente com hash `bcrypt`.
- Isolamento multi-tenant na API e **RLS (Row Level Security)** habilitado em todas as tabelas no Supabase (incluindo `AuditLog`).
- Controle de acesso baseado em papel (`ADMIN` vs. `CARE_GIVER`).
- Portabilidade automatizada (`GET /api/users/me/export`) e exclusão/anonimização pelo titular (`DELETE /api/users/me`).
