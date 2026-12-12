# Monetização — branch de testes

Integração Mercado Pago, assinatura Família de R$ 19,90 por mês por grupo familiar.
Não é necessário apagar o banco. A migração só adiciona a tabela BillingAccount; não altera pacientes nem históricos.

## Contrato

| Recurso | Gratuito | Família |
| --- | --- | --- |
| Pacientes | 1 | 1 |
| Acesso | Responsável que criou a família | Equipe convidada |
| Medicamentos, fotos, doses e consultas | Sim | Sim |
| Histórico acessível | Hoje e 6 dias anteriores, em America/Fortaleza | Completo |
| Relatório PDF e cofre | Não | Sim |
| Arquivos armazenados | Fotos de medicamentos | Fotos e documentos |
| Limite de arquivos | 100 MB por família, 10 MB por envio | 100 MB por família, 10 MB por envio |

O limite contabiliza todos os uploads bem-sucedidos, inclusive arquivos sem documento associado. O fluxo existente exclui apenas o registro do documento, sem remover seu arquivo do Storage; por isso excluir o registro não devolve quota. Essa escolha evita afirmar espaço livre que ainda está ocupado. A remoção física com devolução de quota fica para uma evolução própria.

Famílias sem BillingAccount mantêm o funcionamento anterior (LEGACY) e não recebem oferta de assinatura. Novas famílias são inscritas automaticamente apenas quando BILLING_ENABLED e BILLING_ENROLL_NEW_TENANTS forem true. Não há conversão automática das famílias existentes nem prazo retroativo de 30 dias.

## Testes na infraestrutura atual

O banco atual não contém dados reais e pode ser usado nos testes, conforme decisão do responsável pelo projeto. Não é necessário criar uma segunda API ou apagar o banco: a migração é aditiva. O ambiente atual passará a receber contas e notificações de teste; antes de aceitar usuários reais, revisar as credenciais e o modo de cobrança.

1. Publicar o código da branch após aprovação e aplicar `npx prisma migrate deploy` no banco atual. A migração é `20261201030000_billing_accounts`. Manter `BILLING_ENABLED=false` até código e migração estarem publicados.
3. Criar uma aplicação no Mercado Pago e configurar as credenciais apropriadas para testes de assinaturas. Não enviar tokens em chat, Git ou frontend. Definir no backend:

   ```dotenv
   BILLING_ENABLED=true
   BILLING_ENROLL_NEW_TENANTS=true
   BILLING_FRONTEND_URL=https://agendamed.mwtechnology.com.br
   MP_ACCESS_TOKEN=<credencial-do-vendedor-de-teste>
   MP_WEBHOOK_SECRET=<segredo-de-webhooks>
   MP_LIVE_MODE=false
   ```

4. Manter VITE_API_URL apontando para a API atual, definir VITE_BILLING_ENABLED=true no frontend e fazer um novo build. FRONTEND_URL na API deve permitir a origem `https://agendamed.mwtechnology.com.br` em CORS.
5. Configurar Webhooks no painel Mercado Pago para `https://agendamed-836598383155.us-central1.run.app/api/billing/webhook`, tópicos `subscription_preapproval`, `subscription_authorized_payment` e `payment`. Usar notificações Webhooks assinadas, não IPN.
6. Criar uma nova conta no app. Ela terá BillingAccount e plano gratuito. Acessar “Plano da família” no perfil ou `/assinatura`.
7. Testar assinatura com comprador/cartão de teste aceitos pelo Mercado Pago. Conferir recebimento do webhook e clicar em “Atualizar situação do pagamento” no retorno. Não há liberação pelo parâmetro de retorno da URL.
8. Verificar cancelamento, cobrança recusada e reembolso com notificações reais de homologação antes de habilitar pagamentos reais.

Não há credenciais de Mercado Pago versionadas. Os testes automatizados usam respostas simuladas, sem pagamentos e sem banco real. O responsável relata um teste anterior bem-sucedido com uma conta de teste do Mercado Pago. O ambiente, a configuração do webhook e a confirmação do período pago usados nesse teste não foram registrados. A reprodução desse fluxo em staging e a ativação das cobranças reais em produção permanecem pendentes de verificação.

## Pagamentos e permissões

- Somente ADMIN gerencia checkout, reconciliação e cancelamento. IDs da família vêm da sessão, nunca do body do cliente.
- O checkout cria uma assinatura pendente sem plano associado, com valor e frequência definidos no servidor. Cartões são informados no Mercado Pago, não no AgendaMed.
- Apenas parcelas aprovadas, de R$ 19,90 em BRL, sem reembolso e do modo configurado concedem acesso. “Authorized” na assinatura sozinho não concede plano pago.
- Cada parcela concede um mês de calendário a partir de debit_date; fim de mês é ajustado ao último dia do mês seguinte.
- Webhooks validam HMAC e consultam o estado atual do recurso usando credencial do servidor. Duplicatas recalculam o mesmo período, sem somar meses. Processamento por família é serializado com lock no banco.
- Falhas de processamento retornam 503 para retentativa do provedor; assinatura inválida retorna 401. Notificações de outras assinaturas não cadastradas são ignoradas.
- Cancelar interrompe cobranças futuras e preserva o período pago. Ao vencer, o acesso compartilhado é suspenso, inclusive notificações para convidados; o responsável continua usando o gratuito. Dados não são apagados.
- Reembolsos/contestações removem o período correspondente na próxima reconciliação. O botão de atualização permite reconciliar se um webhook não tiver chegado.
- Arquivos já acessados ou URLs públicas do Storage não são revogados por plano. Esta integração controla as rotas do cofre; não transforma o bucket existente em armazenamento privado.

## Operação e produção

- Código e migração precisam ser publicados de forma coordenada. Aplicar migração antes de ativar flags. Os testes autorizados usam a infraestrutura atual, incluindo o banco existente.
- Não houve deploy nem alteração de credenciais ou dados durante a implementação.
- O CI executa também na branch feat/monetizacao-testes. O workflow de migração está limitado à main, inclusive quando iniciado manualmente.
- Para habilitar cobranças reais, configurar credenciais de produção, segredo de webhook de produção e MP_LIVE_MODE=true, após homologação e autorização do responsável.
- Desativar BILLING_ENABLED remove os limites, mas **não cancela assinaturas nem cobranças no Mercado Pago**. Para suspender apenas novas adesões ao gratuito, desativar BILLING_ENROLL_NEW_TENANTS. Uma reversão de deploy exige acompanhar as assinaturas já existentes.

## Plano para e-mails de vencimento do bônus

1. **Validar a adesão na web.** Exibir a contratação durante os 15 dias para o administrador. Testar login, acesso à página de assinatura, checkout e confirmação do pagamento em staging antes de habilitar o envio. O e-mail leva à página de assinatura do AgendaMed, onde o titular decide se quer iniciar o checkout.
2. **Agendar dois avisos.** Usar `trialUntil` para enviar um aviso até 24 horas antes do fim do bônus e outro no vencimento. O Cloud Scheduler chama uma rota protegida da API, mesmo que o titular não abra o app. A sequência termina no aviso de vencimento.
3. **Selecionar e registrar os envios.** Usar o e-mail do titular atual e uma chave única composta por família, data de vencimento e etapa. Registrar status, tentativas, data de envio e identificador do provedor. Revalidar a elegibilidade antes de cada envio e encerrar a sequência após confirmar a assinatura. Em caso de atraso, enviar somente o aviso que ainda corresponde ao prazo atual.
4. **Configurar a entrega.** Escolher um provedor e validar o domínio remetente. Manter as credenciais no ambiente da API, tratar falhas temporárias com novas tentativas limitadas e interromper mensagens para endereços inválidos ou descadastrados. As mensagens não incluem nomes de pacientes, medicamentos ou outros dados de saúde.
5. **Homologar e ativar.** Simular os dois marcos com contas de teste e validar chamadas repetidas ou simultâneas, atraso do agendamento, falha do provedor e contratação entre as etapas. Acompanhar envios, falhas e duplicatas antes de liberar para produção.

## Validação local

API: `npm test`, `npm run build`, `npx tsc --noEmit --ignoreDeprecations 6.0`, `npx prisma validate`.
Frontend: `npm test`, `npm run lint`, `npm run build`.

## Referências oficiais

- https://www.mercadopago.com.br/developers/pt/docs/subscriptions/integration-configuration/subscription-no-associated-plan/pending-payments
- https://www.mercadopago.com.br/developers/pt/reference/online-payments/subscriptions/authorized-payment-search/get
- https://www.mercadopago.com.br/developers/pt/reference/online-payments/subscriptions/get-authorized-payment/get
- https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-orders/resources/notifications/webhooks
