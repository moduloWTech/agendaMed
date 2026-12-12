import { useEffect } from 'react';
import { ArrowLeft, ShieldCheck, FileText, Mail, CheckCircle2 } from 'lucide-react';
import logoImg from '../assets/logo.png';

const documents = {
  privacy: {
    title: 'Política de Privacidade',
    badge: 'LGPD & Transparência · Versão 2026-12',
    subtitle: 'Entenda como a MW Technology protege, armazena e trata os dados pessoais e sensíveis de saúde da sua família no AgendaMed (Lei nº 13.709/2018 — LGPD).',
    sections: [
      [
        '1. Controlador e Dados Tratados (Art. 5º, I e II)',
        'A MW Technology atua como controladora dos dados pessoais tratados no AgendaMed. Coletamos dados cadastrais (nome, e-mail, telefone/WhatsApp e credenciais de acesso) e, mediante sua inserção voluntária, dados relacionados ao paciente (nome, data de nascimento, medicamentos, doses, consultas, exames e documentos anexados), os quais incluem dados pessoais sensíveis de saúde. Também tratamos dados técnicos de sessão, preferências e tokens de notificação quando autorizados.',
      ],
      [
        '2. Finalidades e Bases Legais (Arts. 7º e 11 da LGPD)',
        'Os dados cadastrais e de autenticação são tratados com base na execução de contrato (Art. 7º, V) e cumprimento de obrigação legal/fiscal em assinaturas (Art. 7º, II). Os dados sensíveis de saúde são tratados exclusivamente mediante seu consentimento específico e destacado (Art. 11, I), registrado com data e versão na criação da conta ou confirmação em tela, para organizar medicamentos, consultas, lembretes, relatórios e o cofre de documentos da família.',
      ],
      [
        '3. Operadores e Transferência Internacional (Art. 33 e Res. CD/ANPD nº 19/2024)',
        'A equipe vinculada ao paciente acessa os registros conforme as permissões definidas pelo administrador da família. Para operar com segurança, utilizamos operadores de infraestrutura e pagamento: Supabase (banco de dados PostgreSQL e armazenamento de arquivos), Google Cloud (hospedagem de API e autenticação Google OAuth), Vercel (hospedagem da interface web) e Mercado Pago (processamento de assinaturas). Parte dessa infraestrutura opera em servidores nos Estados Unidos; essa transferência internacional ocorre sob salvaguardas contratuais e cláusulas-padrão aplicáveis (Art. 33 da LGPD e Resolução CD/ANPD nº 19/2024).',
      ],
      [
        '4. Retenção, Término e Eliminação (Arts. 15 e 16 da LGPD)',
        'Os dados são mantidos enquanto sua conta estiver ativa e forem necessários às finalidades informadas. Ao encerrar sua conta ou revogar o consentimento, seus dados pessoais são eliminados ou anonimizados de forma irreversível (Art. 16), ressalvadas as hipóteses de conservação estritamente necessárias ao cumprimento de obrigação legal ou regulatória (como registros fiscais de pagamentos) e logs técnicos anonimizados.',
      ],
      [
        '5. Segurança da Informação e Incidentes (Arts. 46 e 48 e Res. CD/ANPD nº 15/2024)',
        'Adotamos medidas técnicas e administrativas compatíveis com dados sensíveis de saúde: criptografia em trânsito (HTTPS/TLS), senhas armazenadas com hash seguro, isolamento multi-tenant com Row Level Security (RLS) no banco de dados, controle de acesso por perfil (Administrador e Cuidador) e trilha de auditoria de eventos críticos sem exposição de conteúdo clínico. Em caso de incidente de segurança com risco ou dano relevante, a MW Technology comunicará a ANPD e os titulares afetados no prazo legal de até 3 dias úteis (Art. 48 e Resolução CD/ANPD nº 15/2024).',
      ],
      [
        '6. Seus Direitos e Encarregado / Canal LGPD (Arts. 18 e 41)',
        'Você pode exercer a qualquer momento os direitos do Art. 18 da LGPD: confirmação de tratamento, acesso, correção, portabilidade, eliminação, informação sobre compartilhamento e revogação do consentimento. Diretamente no aplicativo, você pode baixar uma cópia estruturada em JSON em Perfil → Exportar Meus Dados (LGPD) e encerrar sua conta em Perfil → Excluir Minha Conta. Para demais solicitações, utilize o Canal Oficial de Encarregado (DPO) / LGPD da MW Technology abaixo (Resoluções CD/ANPD nº 2/2022 e nº 18/2024).',
      ],
    ],
  },
  terms: {
    title: 'Termos de Uso',
    badge: 'Regras da Plataforma · Versão 2026-12',
    subtitle: 'Condições claras e transparentes para o uso seguro do AgendaMed por familiares e cuidadores.',
    sections: [
      [
        '1. Objeto e Natureza do Serviço',
        'O AgendaMed, mantido pela MW Technology, é uma ferramenta de apoio à organização de medicamentos, consultas, documentos e lembretes de cuidado familiar. O aplicativo não presta atendimento médico, não realiza diagnósticos e não substitui a orientação de profissionais de saúde.',
      ],
      [
        '2. Conta, Consentimento e Equipe de Cuidado',
        'Para criar uma conta, o usuário deve fornecer informações verdadeiras, proteger suas credenciais e manifestar consentimento explícito para o tratamento de dados sensíveis de saúde (LGPD, Art. 11). Ao cadastrar dados de terceiros (como familiares ou pacientes sob seus cuidados), você declara possuir autorização legal ou familiar para fazê-lo.',
      ],
      [
        '3. Registros, Documentos e Lembretes',
        'Confira sempre os horários e dosagens cadastrados com a prescrição médica oficial. A entrega de notificações depende das permissões concedidas, da configuração do sistema operacional e da conectividade do dispositivo. Não utilize o aplicativo como único meio de controle para tratamentos críticos.',
      ],
      [
        '4. Uso Adequado e Segurança',
        'Use o serviço exclusivamente para fins lícitos e respeite a privacidade dos demais membros da família. É proibido tentar acessar dados de terceiros, contornar controles de segurança ou compartilhar credenciais de forma indevida.',
      ],
      [
        '5. Planos, Assinaturas e Privacidade',
        'Os recursos disponíveis dependem do plano ativo na conta (Gratuito ou Família). As condições comerciais são exibidas antes de qualquer contratação. O tratamento de dados pessoais e sensíveis segue integralmente a nossa Política de Privacidade vigente (versão 2026-12).',
      ],
    ],
  },
} as const;

export function LegalScreen({ documentType }: { documentType: keyof typeof documents }) {
  const { title, badge, subtitle, sections } = documents[documentType];
  const isPrivacy = documentType === 'privacy';

  useEffect(() => {
    document.title = `${title} | AgendaMed`;
  }, [title]);

  return (
    <div className="min-h-screen bg-[#F4F8F9] dark:bg-[#050C14] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Header Institucional */}
      <header className="sticky top-0 z-20 backdrop-blur-xl bg-white/85 dark:bg-[#08131E]/85 border-b border-slate-200/70 dark:border-slate-800/80">
        <div className="mx-auto max-w-4xl px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a href="/" className="flex items-center gap-2.5 group">
            <img src={logoImg} alt="AgendaMed" className="w-8 h-8 rounded-xl object-contain" />
            <span className="font-extrabold text-lg tracking-tight text-[#04273A] dark:text-[#CBE6EB]">
              AgendaMed
            </span>
          </a>

          <nav className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900 p-1 rounded-full border border-slate-200/80 dark:border-slate-800">
            <a
              href="/privacidade"
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                isPrivacy
                  ? 'bg-[#04273A] text-white dark:bg-[#CBE6EB] dark:text-[#04273A] shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Privacidade
            </a>
            <a
              href="/termos"
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                !isPrivacy
                  ? 'bg-[#04273A] text-white dark:bg-[#CBE6EB] dark:text-[#04273A] shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Termos de Uso
            </a>
          </nav>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-8 py-8 sm:py-12">
        <a
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#135E70] dark:text-[#CBE6EB] hover:opacity-80 transition-opacity mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para o AgendaMed
        </a>

        {/* Hero Card */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#04273A] via-[#0B3C52] to-[#135E70] text-white p-7 sm:p-10 shadow-xl mb-8">
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#CBE6EB]/10 blur-2xl pointer-events-none" />
          <div className="relative z-10 flex flex-col gap-3">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[#CBE6EB] text-xs font-bold uppercase tracking-wider">
              {isPrivacy ? <ShieldCheck className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
              {badge}
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{title}</h1>
            <p className="text-sm sm:text-base text-[#CBE6EB]/90 max-w-2xl leading-relaxed">{subtitle}</p>
          </div>
        </div>

        {/* Seções em Cards */}
        <article className="space-y-4">
          {sections.map(([heading, body], index) => (
            <section
              key={heading}
              className="rounded-2xl bg-white dark:bg-[#0B1724] p-6 sm:p-7 shadow-sm border border-slate-200/75 dark:border-slate-800/80 transition-shadow hover:shadow-md"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex-shrink-0 w-8 h-8 rounded-xl bg-[#CBE6EB]/50 dark:bg-[#135E70]/35 text-[#04273A] dark:text-[#CBE6EB] font-extrabold text-xs flex items-center justify-center mt-0.5">
                  {String(index + 1).padStart(2, '0')}
                </div>
                <div className="flex-1">
                  <h2 className="text-lg font-bold text-[#04273A] dark:text-white mb-2">{heading}</h2>
                  <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {body}
                  </p>
                </div>
              </div>
            </section>
          ))}

          {/* Card de Contato */}
          <section className="rounded-2xl bg-gradient-to-r from-[#CBE6EB]/45 to-teal-50/70 dark:from-[#0E2536] dark:to-[#0B1C2B] p-6 sm:p-7 border border-[#135E70]/20 dark:border-[#CBE6EB]/15 mt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] flex items-center justify-center flex-shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#04273A] dark:text-white">
                    Canal Oficial de Contato & LGPD
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                    Dúvidas, suporte ou solicitações sobre seus dados pessoais com a MW Technology.
                  </p>
                </div>
              </div>
              <a
                href="mailto:contato.moduloweb@gmail.com"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] text-sm font-bold hover:opacity-90 transition-opacity break-all"
              >
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                contato.moduloweb@gmail.com
              </a>
            </div>
          </section>
        </article>
      </main>

      {/* Rodapé Institucional */}
      <footer className="border-t border-slate-200/70 dark:border-slate-800/80 py-6 mt-8">
        <div className="mx-auto max-w-4xl px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>© {new Date().getFullYear()} AgendaMed — MW Technology. Todos os direitos reservados.</span>
          <a
            href={isPrivacy ? '/termos' : '/privacidade'}
            className="font-semibold text-[#135E70] dark:text-[#CBE6EB] hover:underline"
          >
            Ler {isPrivacy ? 'Termos de Uso' : 'Política de Privacidade'} →
          </a>
        </div>
      </footer>
    </div>
  );
}
