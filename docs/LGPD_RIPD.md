# RIPD — Relatório de Impacto à Proteção de Dados Pessoais (AgendaMed)

**Controladora:** MW Technology  
**Sistema avaliado:** AgendaMed (API, Web/PWA e App Android)  
**Base normativa:** Lei nº 13.709/2018 (LGPD, Arts. 5º XVII, 11, 38, 46 e 48) e Resoluções CD/ANPD nº 15/2024, nº 18/2024 e nº 19/2024  
**Versão:** `2026-12` *(rascunho técnico para revisão jurídica)*

---

## 1. Descrição do Tratamento e Justificativa do RIPD

O **AgendaMed** organiza a rotina de cuidados familiares (medicamentos, doses, consultas, exames e documentos médicos). Por tratar **dados pessoais sensíveis de saúde** (Art. 5º, II da LGPD) e permitir compartilhamento entre familiares/cuidadores, a elaboração do RIPD é recomendada pela ANPD como boa prática de governança e prevenção de riscos.

## 2. Análise de Necessidade e Proporcionalidade

- **Minimização:** coletamos apenas os dados necessários para autenticação e organização da rotina de cuidados. Não exigimos CPF, número de cartão de saúde ou diagnóstico obrigatório para uso básico.
- **Consentimento destacado (Art. 11, I):** novas contas só são criadas mediante aceite explícito (checkbox desmarcado por padrão) para Termos de Uso, Política de Privacidade e tratamento de dados sensíveis de saúde, com data e versão registradas no banco. Contas anteriores recebem modal bloqueante de confirmação.
- **Programa Beta (`/beta`):** orienta explicitamente os testadores a utilizarem dados fictícios e proíbe o envio de dados clínicos identificáveis no formulário de feedback.

## 3. Matriz de Riscos e Medidas de Mitigação

| Risco Identificado | Probabilidade | Impacto | Medidas Técnicas e Administrativas Implementadas |
| :--- | :--- | :--- | :--- |
| **Acesso indevido a dados de outra família (vazamento cross-tenant)** | Baixa | Alto | Isolamento por `tenantId` em todas as rotas da API, **RLS ativo** em todas as tabelas do Supabase e testes automatizados de isolamento multi-tenant. |
| **Cuidador acessando funções administrativas ou pagamentos** | Baixa | Médio | Verificação estrita `role === 'ADMIN'` na API e na interface (`AGENTS.md` Regra 3) + testes automatizados. |
| **Tratamento de dados sensíveis sem base legal comprovável** | Baixa | Alto | Registro auditável de `termsAcceptedAt`, `termsVersion`, `privacyAcceptedAt`, `privacyVersion` e `healthDataConsentAt` no banco + `AuditLog`. |
| **Dificuldade no exercício de direitos do titular (Art. 18)** | Baixa | Médio | Portabilidade self-service (`Perfil → Exportar Meus Dados`), exclusão/anonimização self-service (`Perfil → Excluir Minha Conta`) e canal direto `contato.moduloweb@gmail.com`. |
| **Vazamento de credenciais ou interceptação de tráfego** | Baixa | Alto | HTTPS/TLS obrigatório, `bcrypt` para senhas, JWT com expiração, `passwordHash` nunca retornado em respostas ou exportações. |
| **Incidente de segurança sem resposta tempestiva** | Baixa | Alto | Trilha de auditoria (`AuditLog`) sem dados clínicos + procedimento formal de notificação à ANPD e aos titulares em até **3 dias úteis** (Resolução CD/ANPD nº 15/2024). |

## 4. Plano de Resposta a Incidentes (Art. 48 e Res. CD/ANPD nº 15/2024)

1. **Detecção e contenção imediata:** revogar credenciais/tokens afetados, isolar o componente vulnerável e preservar logs (`AuditLog` e logs do Cloud Run/Supabase).
2. **Avaliação de risco:** verificar se houve comprometimento de dados sensíveis de saúde e quantos titulares foram afetados.
3. **Comunicação legal:** havendo risco ou dano relevante, notificar a **ANPD** e os **titulares afetados** em até **3 dias úteis** a partir do conhecimento do incidente, informando natureza dos dados, medidas adotadas e orientações de proteção.

## 5. Conclusão Técnica

Com a implementação das Fases 1, 2 e 3 (consentimento rastreável, portabilidade, exclusão/anonimização, trilha de auditoria `AuditLog`, RLS no Supabase e textos legais atualizados à versão `2026-12`), o risco residual da operação é **baixo e controlado**. Recomenda-se revisão jurídica final por advogado especialista em LGPD antes da escala comercial ampla.
