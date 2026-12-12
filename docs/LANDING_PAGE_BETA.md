# AgendaMed — Landing page do Programa Beta

**Projeto:** AgendaMed | **Empresa:** MW Technology  
**Data de referência:** 12/12/2026 | **Status:** especificação para implementação

## 1. Contexto e objetivo

AgendaMed é uma aplicação web/PWA e Android para organização do cuidado de pacientes por familiares e cuidadores. Possui agenda de medicamentos, registro de doses, consultas, lembretes, equipe de cuidados, cofre de documentos e relatórios em PDF. O Android está em teste fechado Alpha na Google Play, pacote `br.com.moduloweb.agendamed`.

A landing page deve converter interessados em testadores voluntários, apresentar o produto com credibilidade e explicar claramente a adesão em duas etapas. Público prioritário: empresas de home care, cuidadores de idosos, instituições de longa permanência, profissionais de saúde e familiares. Meta operacional sugerida: 25 testadores, com participação durante 15 dias. Não confundir essa meta com garantia de aprovação na loja.

A campanha será conduzida por e-mails institucionais personalizados da MW Technology, enviados mediante autorização. O convite automático do Google Groups apresentou formatação ruim e caiu no spam em um teste; por isso não será o principal canal de apresentação.

## 2. Estado confirmado e pendências

- Grupo `agendamed-beta@googlegroups.com` criado e vinculado à faixa Alpha; alteração publicada em 10/12/2026, conforme Console apresentado pelo responsável.
- Grupo configurado com entrada aberta, conversas públicas e postagem restrita aos proprietários. Manter lista de membros e e-mails com acesso restrito; não publicar informações pessoais.
- Em 12/12/2026, uma conta previamente convidada conseguiu entrar no grupo, acessar a tela `Become a tester`, aceitar o teste e chegar à página do AgendaMed com botão Install disponível.
- Ainda é necessário validar todo o percurso com uma conta nunca convidada e instalar/testar em aparelho físico. Não declarar homologação integral antes disso.
- A faixa Alpha mostrava release 4 (1.0.0). Não assumir que esse é o build mais recente sem conferir.
- A API concede 15 dias de plano Família a novas famílias elegíveis inscritas no faturamento. Ao vencer, retorna ao Gratuito se não houver período pago vigente. A adesão ao grupo não inicia esse bônus. Não prometer 15 dias de Família a contas existentes.

## 3. Escopo e arquitetura

Preferência proposta: rota pública `/beta` no frontend existente (React, TypeScript, Vite, Tailwind). Antes de implementar, ler README.md, PROGRESS_APLICATION.md, mobile/docs/HANDOVER.md, AGENTS.md e regras locais; verificar a estrutura real, roteamento, tema e assets. Adaptar a rota caso haja uma landing institucional própria. Confirmar URL canônica de produção: os documentos antigos mencionam `agendamed.moduloweb.com.br`, mas o domínio atual precisa ser verificado. Não inventar endereço de publicação.

Não criar backend, banco, autenticação adicional, formulário de inscrição, integração Google API, checkout ou automação de e-mail nesta entrega. Não alterar API, billing, app Android, configuração Alpha ou lógica de notificações. Usar links externos nativos. A LP não conhece o estado real de adesão ao grupo/Play; não simular confirmação ou autorização. Manter a aplicação e rotas existentes intactas. Verificar fallback de SPA para acesso direto e recarregamento de `/beta`, compatibilidade com service worker e ausência de redirecionamento obrigatório ao login.

## 4. Jornada e links oficiais

| Etapa | Ação | Destino |
|---|---|---|
| 0 | E-mail personalizado | URL de produção da LP, a definir |
| 1 | Participar do grupo | https://groups.google.com/g/agendamed-beta |
| 2 | Participar do teste e instalar | https://play.google.com/apps/testing/br.com.moduloweb.agendamed |
| 3 | Enviar feedback | https://forms.gle/nTRMytJgSpmp4Xso7 |

O usuário deve usar a mesma conta Google do Android em ambas as etapas. Primeiro entra no grupo; depois volta à LP e abre o link de teste, aceita `Become a tester` (ou equivalente traduzido), segue o link para a loja e instala. A associação ao grupo concede elegibilidade; não equivale à adesão ao teste. Com entrada aberta e configuração ativa, não se prevê aprovação individual pelo administrador; validar com conta inédita.

Abrir links em nova aba (`target="_blank" rel="noopener noreferrer"`) para manter a LP acessível. Em celular, o sistema pode abrir navegador/Play Store separadamente: instruir o usuário a retornar à página. Não bloquear o segundo botão com estado local ou exigir confirmação artificial. Se o acesso não for reconhecido, conferir a conta Google, confirmar a associação ao grupo e tentar novamente após eventual propagação. Não garantir prazo de propagação.

## 5. Estrutura da página e conteúdo sugerido

### 5.1 Cabeçalho
Logo oficial AgendaMed, identificação Programa Beta, navegação por âncoras: Conheça o app, Como participar, Feedback. CTA `Quero participar` rola até a seção de adesão (não leva diretamente ao Google sem contexto).

### 5.2 Hero
**Título:** Organize a rotina de cuidados de quem precisa de você.

**Texto:** O AgendaMed reúne medicamentos, consultas, lembretes e a equipe de cuidados em um só lugar. Participe do nosso programa Beta e ajude a melhorar uma ferramenta pensada para familiares e cuidadores.

**CTA:** Quero participar dos testes gratuitos.

**Microcopy:** 15 dias de participação voluntária · Android · Sem compromisso de contratação.

Usar mockups com capturas reais do app, sem dados pessoais, sem inventar telas ou funcionalidades.

### 5.3 Benefícios e demonstração
Seis módulos em cards: medicamentos e confirmação de doses; consultas e exames; lembretes; equipe de cuidados; cofre de documentos; relatórios médicos. Explicar que auxilia na organização, não substitui orientação profissional nem garante a administração correta de medicamentos. Apresentar imagens reais de agenda, consultas, prontuário e perfil, com legendas curtas. Não afirmar que todas as funções são gratuitas permanentemente.

### 5.4 Participação — seção principal (âncora `#participar`)
**Título:** Seja um testador do AgendaMed.

**Introdução:** Você precisará de um celular Android e da conta Google utilizada na Play Store. Complete os dois passos abaixo, na ordem.

**Passo 1 — Libere seu acesso**
Entre no grupo oficial de testadores. Faça login no Google, se necessário, e confirme sua participação. Depois retorne a esta página.

Botão: `Participar do grupo` → URL Google Groups. A página do grupo poderá apresentar opções como Participar do grupo e, para previamente convidados, Aceitar convite. Não prometer texto idêntico em todos os idiomas.

**Passo 2 — Participe do teste e instale**
Com a mesma conta Google, abra a página de teste. Clique em Tornar-se um testador (Become a tester), siga para a loja e instale o AgendaMed.

Botão: `Participar do teste e instalar` → URL de opt-in Google Play. Não usar a ficha da loja como substituta do opt-in.

**Aviso:** Se aparecer que o aplicativo não está disponível, confira se entrou no grupo com a mesma conta usada na Play Store. Se necessário, tente novamente posteriormente ou entre em contato conosco.

### 5.5 Durante os 15 dias
- Explore agenda, horários, consultas, lembretes e confirmação de doses com dados fictícios.
- Experimente a organização de equipe quando disponível no plano.
- Permaneça inscrito durante o período, utilize o app regularmente e relate dificuldades reais.
- Novas famílias elegíveis recebem bônus de 15 dias do plano Família a partir do cadastro, sem cobrança automática pelo bônus. Após o prazo, retornam ao Gratuito se não houver período pago vigente.
- Não usar o beta como único meio de lembrar medicamentos ou realizar cuidados reais; versões de teste podem apresentar falhas.

### 5.6 Feedback e suporte
**Título:** Sua experiência ajuda a melhorar o AgendaMed.

Botão `Enviar meu feedback` → formulário oficial existente. Orientar a não incluir dados de saúde identificáveis, receitas reais, senhas ou informações de terceiros. Contato: `contato.moduloweb@gmail.com` (link mailto). Não prometer atendimento 24h.

### 5.7 FAQ
- Preciso pagar? Não há compromisso financeiro para participar do beta. Bônus Família somente para novas famílias elegíveis.
- Preciso de convite individual? O fluxo foi configurado para entrada aberta pelo grupo; caso haja dificuldade, contate o suporte.
- Por que dois passos? Grupo autoriza elegibilidade, Google Play registra a adesão.
- Posso usar iPhone? Este programa é para Android. Existe versão web/PWA, mas ela não substitui a adesão ao teste Android.
- Posso usar dados reais? Nesta fase recomendamos dados fictícios.
- Como envio sugestões? Pelo formulário oficial ou contato de suporte.

### 5.8 Rodapé
Logo AgendaMed, Desenvolvido pela MW Technology, https://mwtechnology.com.br, contato institucional e links de privacidade/termos existentes após verificar funcionamento e URL. Não inventar documentos legais.

## 6. Direção visual (proposta, não design homologado)

Priorizar aparência acolhedora, profissional, acessível e consistente com o produto, sem estética de hospital genérico. Extrair cores, tipografia, logo e tokens reais do frontend/mobile antes de definir novos valores. Como fallback visual apenas, explorar verde-água/teal, superfícies claras e detalhes coral da identidade visível na loja; não assumir códigos hex oficiais.

- Mobile-first; 320 px a desktop amplo, sem rolagem horizontal.
- Container sugerido 1120–1200 px; espaçamento horizontal 16–24 px mobile e 32 px desktop; seções 48–80 px; grid responsivo 1/2/3 colunas conforme conteúdo.
- Escala de espaçamento preferencial do projeto, fallback 4/8/12/16/24/32/48/64 px; tipografia existente, corpo >=16 px e títulos fluidos; alvos interativos >=44 px.
- Hero com duas colunas no desktop e CTA antes das imagens no mobile. Seção de inscrição em dois cards numerados, empilhados no celular. Ação principal bem destacada, secundária igualmente acessível.
- Contraste WCAG AA como objetivo; foco visível, sem depender apenas de cor, navegação por teclado, texto alternativo, landmarks e headings semânticos. Respeitar prefers-reduced-motion. Evitar animações pesadas, carrossel automático e popups intrusivos.
- Não utilizar screenshots de terceiros ou dados reais. Se assets oficiais faltarem, sinalizar pendência ao responsável.

## 7. Implementação e testes

Centralizar os três links em constantes tipadas, por exemplo `BETA_LINKS` (localização conforme arquitetura real). Criar componentes apenas quando coerentes com padrões existentes. SEO: título e descrição específicos, metadados de compartilhamento com asset oficial se disponível; confirmar estratégia de indexação com responsável (sugestão: noindex durante beta se campanha restrita a convites, sem bloquear acesso direto). Sem pixels de rastreamento ou coleta de dados adicionais nesta fase.

Critérios de aceite:
- A rota pública renderiza sem sessão, inclusive após refresh e acesso direto.
- CTA do hero leva à seção de participação; os três links externos correspondem exatamente aos destinos definidos e são utilizáveis no celular.
- LP permanece acessível após abrir grupo/loja; instruções explicitam mesma conta e retorno à LP.
- Não se declara adesão concluída sem confirmação externa; passos funcionam independentemente de localStorage.
- Layout válido em 320, 375, 768, 1024 e 1440 px; sem overflow; teclado e foco funcionais.
- Imagens reais otimizadas, sem dados pessoais; links legais e suporte verificados.
- Testar conta deslogada, conta sem convite prévio, conta membro do grupo e conta Google diferente na Play Store; registrar resultados. Instalar em aparelho físico e confirmar adesão, sem manipular contagem de testadores.
- Rodar testes, lint, typecheck e build conforme scripts reais do frontend; não alterar testes para mascarar erros. Testes de rotas existentes devem continuar passando.

## 8. Fluxo de entrega e governança

Inspecionar `git status` e branch atual antes de editar; preservar alterações existentes. Implementar em ambiente de desenvolvimento/branch autorizada, apresentar diff, arquivos alterados, comandos e resultados, screenshots da LP em mobile e desktop, pendências e URL de preview se já disponível. Seguir staging antes de main. Não fazer commit, push, deploy, merge ou alteração no Console sem autorização explícita. Não gerar novo AAB somente para a LP.

## 9. Operação da campanha (fora do escopo de código)

MW Technology enviará convites personalizados pelo Gmail com link da LP; evitar disparos indiscriminados e respeitar pedidos de não contato. O grupo e Play Store administram elegibilidade e adesão. Acompanhamento e feedback poderão ser conduzidos por e-mail mediante autorização; automação ainda não configurada nem validada. A LP não precisa monitorar adesão individual. A meta operacional é 25 participantes, não uma previsão de conversão. Validar requisitos atuais no Console antes de solicitar produção.

## 10. Referências internas

README.md — arquitetura e funcionalidades; PROGRESS_APLICATION.md — progresso e regras de negócio; HANDOVER.md (mobile/docs/HANDOVER.md no repositório documentado) — diretrizes, testes e contratos mobile. As evidências da conversa de 10–12/12/2026 atualizam o status da faixa Alpha e do grupo; divergências dos documentos devem ser verificadas no código e Console, não corrigidas por suposição.
