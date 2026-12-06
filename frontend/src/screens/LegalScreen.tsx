import { useEffect } from 'react';
import { ArrowLeft, ShieldCheck, FileText, Mail, CheckCircle2 } from 'lucide-react';
import logoImg from '../assets/logo.png';

const documents = {
  privacy: {
    title: 'Política de Privacidade',
    badge: 'LGPD & Transparência',
    subtitle: 'Entenda como protegemos, armazenamos e tratamos os dados da sua família no AgendaMed.',
    sections: [
      [
        'Dados tratados',
        'O AgendaMed usa dados de cadastro, como nome, e-mail e telefone, para identificar a conta e permitir o acesso. Os usuários podem registrar informações do paciente, medicamentos, doses, consultas e documentos. Esses registros podem conter dados sensíveis de saúde. O serviço também utiliza informações de sessão e, quando habilitadas, permissões e dados técnicos para enviar notificações.',
      ],
      [
        'Finalidades',
        'Usamos os dados para operar a conta, administrar o acesso de familiares e cuidadores, organizar a agenda, armazenar documentos, gerar relatórios e enviar lembretes. Também podemos tratar dados para prestar suporte, proteger o serviço e cumprir obrigações legais, conforme a hipótese legal aplicável a cada finalidade.',
      ],
      [
        'Acesso e fornecedores',
        'A equipe vinculada ao paciente pode acessar os registros conforme as permissões da família. Fornecedores de infraestrutura, armazenamento, autenticação e notificações processam dados conforme o serviço utilizado. Ao escolher entrar com Google, o AgendaMed recebe os dados necessários para autenticar a conta.',
      ],
      [
        'Permissões do dispositivo',
        'A câmera, a galeria e o seletor de arquivos são usados quando você decide anexar conteúdo. As notificações podem ser ativadas ou desativadas nas configurações do dispositivo.',
      ],
      [
        'Conservação e segurança',
        'Os dados são mantidos enquanto necessários às finalidades descritas, observadas as obrigações legais e as situações de conservação autorizadas pela LGPD. O AgendaMed usa HTTPS e controles de acesso por conta e equipe.',
      ],
      [
        'Seus direitos',
        'Você pode solicitar confirmação do tratamento, acesso, correção e informações sobre compartilhamento. Conforme o caso, também pode solicitar portabilidade, eliminação, anonimização ou bloqueio de dados, além de revogar o consentimento quando ele for a base do tratamento. Você também pode excluir sua conta diretamente em Perfil → Excluir Minha Conta ou usar o contato abaixo para encaminhar a solicitação à MW Technology.',
      ],
    ],
  },
  terms: {
    title: 'Termos de Uso',
    badge: 'Regras da Plataforma',
    subtitle: 'Condições claras e transparentes para o uso seguro do AgendaMed por familiares e cuidadores.',
    sections: [
      [
        'O serviço',
        'O AgendaMed, mantido pela MW Technology, ajuda a organizar medicamentos, consultas, documentos e lembretes de cuidado. Use os registros e lembretes como apoio à organização. Em caso de dúvidas sobre tratamento, doses ou horários, consulte o profissional de saúde responsável.',
      ],
      [
        'Conta e equipe de cuidado',
        'Mantenha seus dados de cadastro atualizados e proteja suas credenciais. Convide apenas pessoas autorizadas a participar do cuidado e revise os acessos da equipe quando necessário. Cadastre dados de terceiros somente quando estiver autorizado a fazê-lo.',
      ],
      [
        'Registros e lembretes',
        'Confira os dados cadastrados com a prescrição e as orientações da equipe de saúde. A entrega de lembretes depende das permissões, da configuração do dispositivo e, quando aplicável, da conexão com a internet. Acompanhe os horários pelos meios indicados pela equipe de saúde.',
      ],
      [
        'Uso da plataforma',
        'Use o serviço para fins lícitos e respeite a privacidade das demais pessoas. Preserve a segurança das contas e acesse apenas dados e recursos para os quais você tem autorização.',
      ],
      [
        'Planos e privacidade',
        'Os recursos disponíveis dependem do plano apresentado na sua conta. Consulte as condições exibidas antes de contratar. A Política de Privacidade descreve como o AgendaMed trata dados pessoais.',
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
