# Diretrizes do Projeto AgendaMed

## 1. Controle de Versão (Git & Deploy)
- **NÃO realizar `git commit` ou `git push` automaticamente:**
  - O assistente NUNCA deve criar commits ou enviar alterações para o repositório remoto (`git push`) sem antes perguntar e receber autorização explícita do usuário.
  - O fluxo padrão deve ser:
    1. Implementar as alterações de código solicitadas.
    2. Validar a qualidade (testes unitários com `npm test`, build e tipagem).
    3. **Atualizar a documentação de progresso antes de qualquer commit:** manter `mobile/docs/HANDOVER.md` e `docs/PROGRESS_APLICATION.md` atualizados com o que foi feito, decisões técnicas e o que falta fazer.
    4. Apresentar o resumo das alterações e os arquivos modificados para o usuário.
    5. Perguntar se o usuário aprova o commit e o push antes de executar comandos do Git.

## 2. Padrões de Interface e Experiência do Usuário (UI/UX)
- **Proibido o uso de `alert()` nativo:** Sempre utilizar componentes de modais do design system para confirmações, avisos e mensagens de erro.
- **Mensagens de Erro Claras:** Sempre extrair e exibir mensagens de erro amigáveis em português (`error.message`) em vez de códigos HTTP ou mensagens técnicas brutas como `"Bad Request"`.

## 3. Segurança e Permissões
- Ações administrativas (como remover membros da equipe ou alterar cargos) devem ser visíveis e permitidas exclusivamente para usuários com cargo `role === 'ADMIN'`.

## 4. Arquitetura Multi-Dispositivo (Mobile vs. Desktop/Tablet)
- **Regra de Ouro do Modo Mobile:** O layout mobile está 100% homologado e finalizado. NUNCA alterar, quebrar ou regredir o layout mobile existente a menos que expressamente solicitado pelo usuário.
- **Modo Desktop & Tablet Dedicado:**
  - Criar interfaces ricas e pensadas para telas médias e grandes (`md:`, `lg:`, `xl:`), aproveitando todo o espaço horizontal da tela (Sidebar/Header superior, Hero, cards em grid, efeitos suaves de scroll e micro-animações).
  - Remover elementos exclusivos de mobile (como a Bottom Navigation Bar fixa no rodapé) na visualização desktop/tablet.
  - Manter 100% da lógica de negócio e regras já existentes, focando as melhorias puramente no design e apresentação visual desktop.

## 5. Diretrizes Rigorosas de Testes de Software (Filosofia da Fonte da Verdade)
- **O Teste é o Contrato Inviolável:** Na MW Technology, os testes automatizados representam a especificação e as regras de negócio escritas em pedra.
- **NUNCA alterar o teste para mascarar falhas de código:** Se um teste que antes passava começar a falhar após uma alteração no código, NUNCA altere o teste para se adequar ao erro ou enfraquecer asserções. O erro está no código da aplicação e é a aplicação que deve ser corrigida para atender ao teste.
- **Evolução de Requisitos (TDD):** Caso uma regra de negócio mude intencionalmente por decisão de produto, o teste deve ser atualizado primeiro para refletir o novo contrato e o código implementado em seguida.
- **Proteção Anti-Regressão:** Toda funcionalidade crítica (cálculo de doses, rotas de cron, autenticação, permissões, multi-tenant) deve possuir cobertura de testes automatizados isolados e passar 100% no CI antes de qualquer deploy.

## 6. Preservação do Funcionamento Existente
- **Não alterar as regras de negócio nem o layout do que já está funcionando**, em mobile, tablet ou desktop.
- Antes de qualquer modificação, perguntar: **“Isso vai alterar ou prejudicar algo que já estava funcionando?”** Avaliar o impacto nos fluxos existentes, nas permissões, nos dados e na interface.
- Se a resposta for sim, **não executar essa alteração**. Procurar uma alternativa que preserve o funcionamento e o layout existentes.
- Se não houver uma alternativa segura, **perguntar ao usuário antes de prosseguir**, explicando o conflito e as opções para encontrar uma solução em conjunto.
- Esta regra também se aplica à implementação de planos, monetização e limites de acesso. Um plano proposto não autoriza implicitamente mudanças no comportamento existente que contrariem esta diretriz.
