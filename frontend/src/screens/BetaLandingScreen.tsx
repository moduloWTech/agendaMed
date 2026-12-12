import { useEffect } from 'react';
import {
  Pill,
  Stethoscope,
  Bell,
  Users,
  FolderLock,
  FileText,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Mail,
  MessageSquareHeart,
  ChevronDown,
  Smartphone,
  ShieldCheck,
} from 'lucide-react';
import logoImg from '../assets/logo.png';
import heroPhoto from '../assets/beta-hero.png';
import familyPhoto from '../assets/beta-family.png';
import { BETA_LINKS } from '../constants/betaLinks';

const BENEFITS = [
  {
    icon: Pill,
    title: 'Medicamentos e confirmação de doses',
    description: 'Organize horários, frequências e registre a confirmação de cada dose tomada ao longo do dia.',
    accent: 'mint',
  },
  {
    icon: Stethoscope,
    title: 'Consultas e exames',
    description: 'Acompanhe datas, especialistas, locais e observações de preparo em um só lugar.',
    accent: 'coral',
  },
  {
    icon: Bell,
    title: 'Lembretes no aparelho',
    description: 'Configure alertas no Android para apoiar a rotina e não perder horários importantes.',
    accent: 'mint',
  },
  {
    icon: Users,
    title: 'Equipe de cuidados',
    description: 'Compartilhe a rotina com familiares e cuidadores com controle claro de acesso.',
    accent: 'coral',
  },
  {
    icon: FolderLock,
    title: 'Cofre de documentos',
    description: 'Centralize receitas, exames e laudos em PDF ou foto com acesso organizado.',
    accent: 'mint',
  },
  {
    icon: FileText,
    title: 'Relatórios médicos em PDF',
    description: 'Gere relatórios de adesão medicamentosa para levar às consultas médicas.',
    accent: 'coral',
  },
] as const;

const FAQS = [
  {
    q: 'Preciso pagar para participar?',
    a: 'Não há compromisso financeiro para participar do programa Beta. Novas famílias elegíveis recebem um bônus de 15 dias do plano Família a partir do cadastro, sem cobrança automática.',
  },
  {
    q: 'Preciso de convite individual?',
    a: 'O fluxo foi configurado para entrada aberta pelo grupo oficial de testadores. Caso tenha qualquer dificuldade de acesso, fale com nosso suporte por e-mail.',
  },
  {
    q: 'Por que existem dois passos?',
    a: 'O Passo 1 (grupo no Google) autoriza a elegibilidade da sua conta Google. O Passo 2 (Google Play) registra oficialmente sua adesão ao teste e libera o botão de instalação.',
  },
  {
    q: 'Posso usar iPhone?',
    a: 'Este programa de testes fechados é voltado para celulares Android. O AgendaMed também possui versão web/PWA, mas ela não substitui a adesão ao teste Android.',
  },
  {
    q: 'Posso usar dados reais de saúde?',
    a: 'Nesta fase de testes recomendamos utilizar dados fictícios e não usar o beta como único meio de lembrar medicamentos ou conduzir cuidados reais.',
  },
  {
    q: 'Como envio sugestões ou relato um problema?',
    a: 'Use o formulário oficial de feedback nesta página ou envie um e-mail para contato.moduloweb@gmail.com (sem incluir dados de saúde identificáveis ou senhas).',
  },
] as const;

export function BetaLandingScreen() {
  useEffect(() => {
    document.title = 'Programa Beta Android | AgendaMed';
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        'Participe do Programa Beta Android do AgendaMed. Organize medicamentos, consultas, lembretes e equipe de cuidados em família.'
      );
    }
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.setAttribute('name', 'robots');
      document.head.appendChild(robots);
    }
    robots.setAttribute('content', 'noindex, nofollow');
  }, []);

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#04273A] overflow-x-clip selection:bg-[#5CB8A5]/30">
      {/* 5.1 CABEÇALHO FIXO */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-xl border-b border-slate-200/80 shadow-sm">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-18 flex items-center justify-between gap-4 py-3">
          <a href="#topo" className="flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#135E70] rounded-xl">
            <img
              src={logoImg}
              alt="Logo AgendaMed"
              className="w-10 h-10 rounded-xl object-contain shadow-sm"
            />
            <div className="flex items-center gap-2.5">
              <span className="font-extrabold text-xl tracking-tight text-[#04273A]">AgendaMed</span>
              <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E4F5EF] text-[#135E70]">
                Programa Beta
              </span>
            </div>
          </a>

          <nav aria-label="Navegação principal" className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#conheca" className="hover:text-[#04273A] transition-colors">
              Conheça o app
            </a>
            <a href="#participar" className="hover:text-[#04273A] transition-colors">
              Como participar
            </a>
            <a href="#feedback" className="hover:text-[#04273A] transition-colors">
              Feedback
            </a>
            <a href="#faq" className="hover:text-[#04273A] transition-colors">
              FAQ
            </a>
          </nav>

          <a
            href="#participar"
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F2785C] hover:bg-[#e36649] text-white text-sm font-bold shadow-md shadow-[#F2785C]/25 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#F2785C]"
          >
            Quero participar
          </a>
        </div>
      </header>

      <main id="topo">
        {/* 5.2 HERO VIBRANTE (CARD BRANCO + SELO CORAL + MOCKUP 3D + FOTO HUMANA) */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#1EC8A5] via-[#179C8E] to-[#0D5B6E] py-12 sm:py-16 lg:py-20">
          {/* Marca d'água tipográfica sutil ao fundo */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 overflow-hidden opacity-[0.07] flex items-center justify-around font-black text-white text-5xl sm:text-7xl tracking-widest uppercase"
          >
            <span className="-rotate-90 whitespace-nowrap">CUIDADO</span>
            <span className="-rotate-90 whitespace-nowrap hidden md:inline">ACOLHIMENTO</span>
            <span className="-rotate-90 whitespace-nowrap hidden lg:inline">FAMÍLIA</span>
            <span className="-rotate-90 whitespace-nowrap">CONFORTO</span>
          </div>

          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Coluna Esquerda: Card Branco Flutuante + Selo Coral + CTA */}
            <div className="lg:col-span-6 flex flex-col items-start">
              <div className="w-full bg-white rounded-3xl p-6 sm:p-8 shadow-2xl shadow-[#04273A]/20 border border-white/80">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E4F5EF] text-[#135E70] text-xs font-bold uppercase tracking-wider mb-4">
                  <Smartphone className="w-3.5 h-3.5" />
                  Programa Beta Android · Teste Fechado
                </span>

                <h1 className="text-3xl sm:text-4xl font-extrabold text-[#04273A] leading-[1.15] tracking-tight mb-4">
                  Organize a rotina de cuidados de quem precisa de você.
                </h1>

                <p className="text-base sm:text-[17px] text-slate-600 leading-relaxed">
                  O <strong className="text-[#04273A]">AgendaMed</strong> reúne{' '}
                  <strong className="text-[#04273A]">medicamentos, consultas, lembretes</strong> e a{' '}
                  <strong className="text-[#04273A]">equipe de cuidados</strong> em um só lugar. Participe do nosso
                  programa Beta e ajude a melhorar uma ferramenta pensada para familiares e cuidadores.
                </p>
              </div>

              {/* Selo Coral de Apresentação (sem venda) */}
              <div className="-mt-4 ml-4 sm:ml-6 relative z-20 inline-flex flex-wrap items-center gap-2 px-5 py-3 rounded-2xl bg-[#F2785C] text-white shadow-xl shadow-[#04273A]/20">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-90">Participação voluntária</span>
                <span className="text-lg font-extrabold">15 dias gratuitos · Android</span>
              </div>

              {/* CTA Principal + Secundário */}
              <div className="mt-6 flex flex-wrap items-center gap-4 w-full">
                <a
                  href="#participar"
                  className="inline-flex items-center justify-center min-h-[52px] px-7 py-3.5 rounded-2xl bg-[#04273A] hover:bg-[#083852] text-white text-base font-bold shadow-xl shadow-[#04273A]/25 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-white w-full sm:w-auto"
                >
                  Quero participar dos testes gratuitos
                </a>
                <a
                  href="#conheca"
                  className="inline-flex items-center justify-center min-h-[48px] px-4 py-2 text-white font-bold text-sm underline underline-offset-4 hover:opacity-90"
                >
                  Conheça os recursos
                </a>
              </div>

              <p className="mt-3 text-xs sm:text-sm font-medium text-white/90">
                15 dias de participação voluntária · Android · Sem compromisso de contratação.
              </p>
            </div>

            {/* Coluna Direita: Mockup Smartphone + Foto Humana Acolhedora */}
            <div className="lg:col-span-6 relative flex flex-col sm:flex-row items-center justify-center gap-5">
              {/* Mockup de Smartphone com dados fictícios */}
              <div className="w-full max-w-[270px] bg-white rounded-[32px] p-4 shadow-2xl shadow-[#04273A]/30 border-4 border-[#04273A] sm:-rotate-2 transition-transform hover:rotate-0">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                  <img src={logoImg} alt="" className="w-7 h-7 rounded-lg object-contain" />
                  <div>
                    <p className="text-xs font-extrabold text-[#04273A]">Olá, Ana</p>
                    <p className="text-[11px] text-slate-500">Cuidando de Dona Helena</p>
                  </div>
                </div>

                <p className="text-[11px] font-bold uppercase tracking-wider text-[#135E70] mt-3 mb-2">
                  Medicamentos de Hoje (exemplo)
                </p>

                <div className="space-y-2">
                  <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#F4F7FA]">
                    <span className="px-2 py-1 rounded-lg bg-[#10B981] text-white text-[11px] font-bold">08:00</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#04273A] truncate">Losartana 50mg</p>
                      <p className="text-[10px] text-slate-500">12 em 12h · Confirmada</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#F4F7FA]">
                    <span className="px-2 py-1 rounded-lg bg-[#CBE6EB] text-[#04273A] text-[11px] font-bold">14:00</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#04273A] truncate">Metformina 850mg</p>
                      <p className="text-[10px] text-slate-500">Após almoço · Programada</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#F4F7FA]">
                    <span className="px-2 py-1 rounded-lg bg-[#CBE6EB] text-[#04273A] text-[11px] font-bold">20:00</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#04273A] truncate">Sinvastatina 20mg</p>
                      <p className="text-[10px] text-slate-500">1x ao dia · Programada</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Foto Humana Acolhedora */}
              <div className="w-full max-w-[300px] sm:max-w-[280px] relative">
                <img
                  src={heroPhoto}
                  alt="Familiar sorridente acompanhando a rotina de cuidados de uma pessoa idosa em casa"
                  className="w-full h-[300px] sm:h-[340px] object-cover rounded-[28px] shadow-2xl shadow-[#04273A]/30 border-4 border-white/85"
                />
                <div className="mt-3 sm:mt-0 sm:absolute sm:-bottom-4 sm:left-3 sm:right-3 bg-white/95 backdrop-blur-md rounded-2xl px-3.5 py-2.5 shadow-lg border border-slate-100 flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#10B981] flex-shrink-0" />
                  <p className="text-xs font-semibold text-[#04273A] leading-snug">
                    Mais tranquilidade para quem cuida e para quem é cuidado.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5.3 BENEFÍCIOS */}
        <section id="conheca" className="py-16 sm:py-20 bg-white">
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="inline-flex px-3 py-1 rounded-full bg-[#FFEBE4] text-[#D95338] text-xs font-bold uppercase tracking-wider mb-3">
                Conheça o app
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#04273A] tracking-tight">
                Medicamentos, consultas e cuidado em família
              </h2>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                O AgendaMed auxilia na organização da rotina de cuidados. Ele não substitui orientação médica
                profissional nem garante a administração correta de medicamentos.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {BENEFITS.map((item) => {
                const Icon = item.icon;
                const isCoral = item.accent === 'coral';
                return (
                  <div
                    key={item.title}
                    className="rounded-3xl bg-[#F9FAFB] p-6 sm:p-7 border border-slate-200/80 hover:shadow-md transition-shadow"
                  >
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${
                        isCoral ? 'bg-[#FFEBE4] text-[#D95338]' : 'bg-[#E4F5EF] text-[#135E70]'
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold text-[#04273A] mb-2">{item.title}</h3>
                    <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* VITRINE ACOLHEDORA (FOTO HUMANA 2) */}
        <section className="py-16 bg-gradient-to-r from-[#E6F5F0] via-[#F7FBF9] to-[#FFF2EA]">
          <div className="mx-auto max-w-6xl px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <img
                src={familyPhoto}
                alt="Cuidadora e familiar organizando a rotina diária juntas em ambiente acolhedor"
                className="w-full h-[280px] sm:h-[340px] object-cover rounded-3xl shadow-xl border-4 border-white"
              />
            </div>
            <div className="lg:col-span-6 space-y-4">
              <span className="inline-flex px-3 py-1 rounded-full bg-white text-[#135E70] text-xs font-bold uppercase tracking-wider shadow-sm">
                Feito para pessoas reais
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#04273A] leading-tight">
                Menos preocupação no dia a dia, mais tempo de qualidade juntos.
              </h2>
              <p className="text-base text-slate-700 leading-relaxed">
                Pensado para empresas de home care, cuidadores de idosos, instituições de longa permanência,
                profissionais de saúde e familiares que dividem o cuidado.
              </p>
              <p className="text-sm text-slate-600">
                Alguns recursos avançados fazem parte do plano Família; novas famílias elegíveis recebem 15 dias de
                bônus para conhecer a experiência completa.
              </p>
            </div>
          </div>
        </section>

        {/* 5.4 PARTICIPAÇÃO (#participar) */}
        <section id="participar" className="py-16 sm:py-20 bg-white scroll-mt-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <div className="text-center max-w-2xl mx-auto mb-8">
              <span className="inline-flex px-3 py-1 rounded-full bg-[#E4F5EF] text-[#135E70] text-xs font-bold uppercase tracking-wider mb-3">
                Como participar
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#04273A] tracking-tight">
                Seja um testador do AgendaMed.
              </h2>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Você precisará de um celular Android e da conta Google utilizada na Play Store. Complete os dois passos
                abaixo, na ordem.
              </p>
            </div>

            <div
              role="note"
              className="mb-8 rounded-2xl bg-[#FFF6EB] border border-[#F2B880] px-5 py-4 flex items-start gap-3.5 max-w-3xl mx-auto"
            >
              <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm sm:text-[15px] text-[#78350F] leading-relaxed">
                <strong className="font-bold">Importante — use a mesma conta Google nos dois passos:</strong> entre no
                grupo (Passo 1) e acesse a Google Play (Passo 2) utilizando exatamente o mesmo e-mail Gmail configurado
                na Play Store do seu celular Android.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
              {/* Passo 1 */}
              <div className="rounded-3xl bg-[#F9FAFB] p-7 sm:p-9 border-2 border-[#5CB8A5]/50 flex flex-col justify-between gap-6">
                <div>
                  <span className="inline-flex px-3 py-1 rounded-full bg-[#E4F5EF] text-[#135E70] text-xs font-extrabold uppercase tracking-wider mb-4">
                    Passo 1 de 2
                  </span>
                  <h3 className="text-2xl font-extrabold text-[#04273A] mb-3">Libere seu acesso</h3>
                  <p className="text-base text-slate-600 leading-relaxed">
                    Entre no grupo oficial de testadores. Faça login no Google, se necessário, e confirme sua
                    participação. Depois <strong>retorne a esta página</strong>.
                  </p>
                </div>
                <div>
                  <a
                    href={BETA_LINKS.googleGroup}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-[52px] w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-[#135E70] hover:bg-[#0e4a59] text-white text-base font-bold shadow-md transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#135E70]"
                  >
                    Participar do grupo
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <p className="mt-2.5 text-xs text-slate-500">Abre em nova aba · Google Groups oficial</p>
                </div>
              </div>

              {/* Passo 2 */}
              <div className="rounded-3xl bg-gradient-to-br from-[#04273A] via-[#0B3C52] to-[#135E70] p-7 sm:p-9 text-white shadow-xl flex flex-col justify-between gap-6">
                <div>
                  <span className="inline-flex px-3 py-1 rounded-full bg-white/15 text-[#CBE6EB] text-xs font-extrabold uppercase tracking-wider mb-4">
                    Passo 2 de 2
                  </span>
                  <h3 className="text-2xl font-extrabold text-white mb-3">Participe do teste e instale</h3>
                  <p className="text-base text-[#CBE6EB] leading-relaxed">
                    Com a <strong className="text-white">mesma conta Google</strong>, abra a página de teste. Clique em{' '}
                    <strong className="text-white">Tornar-se um testador (Become a tester)</strong>, siga para a loja e
                    instale o AgendaMed.
                  </p>
                </div>
                <div>
                  <a
                    href={BETA_LINKS.playTesting}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-[52px] w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-[#F2785C] hover:bg-[#e36649] text-white text-base font-bold shadow-lg shadow-[#F2785C]/25 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#F2785C]"
                  >
                    Participar do teste e instalar
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <p className="mt-2.5 text-xs text-[#94A3B8]">Abre em nova aba · Google Play Testing</p>
                </div>
              </div>
            </div>

            {/* Aviso Mesma Conta */}
            <div className="mt-8 rounded-2xl bg-amber-50 border border-amber-200 p-5 flex items-start gap-3.5">
              <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-amber-900 leading-relaxed">
                <strong>Atenção:</strong> se aparecer que o aplicativo não está disponível, confira se entrou no grupo
                com a mesma conta Google usada na Play Store. Se necessário, aguarde alguns instantes, tente novamente ou
                entre em contato conosco.
              </p>
            </div>
          </div>
        </section>

        {/* 5.5 DURANTE OS 15 DIAS + 5.6 FEEDBACK */}
        <section id="feedback" className="py-16 bg-[#F4F7FA] scroll-mt-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
            <div className="rounded-3xl bg-white p-7 sm:p-8 border border-slate-200/80 shadow-sm">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E4F5EF] text-[#135E70] text-xs font-bold uppercase tracking-wider mb-4">
                <ShieldCheck className="w-3.5 h-3.5" />
                Durante os 15 dias
              </span>
              <h2 className="text-2xl font-extrabold text-[#04273A] mb-4">Como participar com segurança</h2>
              <ul className="space-y-3 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] flex-shrink-0 mt-1" />
                  <span>Explore agenda, horários, consultas, lembretes e confirmação de doses com dados fictícios.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] flex-shrink-0 mt-1" />
                  <span>Experimente a organização de equipe quando disponível no plano.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] flex-shrink-0 mt-1" />
                  <span>Permaneça inscrito durante o período, utilize o app regularmente e relate dificuldades reais.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] flex-shrink-0 mt-1" />
                  <span>
                    Novas famílias elegíveis recebem bônus de 15 dias do plano Família a partir do cadastro, sem cobrança
                    automática. Após o prazo, retornam ao Gratuito se não houver período pago vigente.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-1" />
                  <span>
                    <strong>Importante:</strong> não use o beta como único meio de lembrar medicamentos ou realizar
                    cuidados reais; versões de teste podem apresentar falhas.
                  </span>
                </li>
              </ul>
            </div>

            <div className="rounded-3xl bg-white p-7 sm:p-8 border border-slate-200/80 shadow-sm flex flex-col justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFEBE4] text-[#D95338] text-xs font-bold uppercase tracking-wider mb-4">
                  <MessageSquareHeart className="w-3.5 h-3.5" />
                  Feedback e suporte
                </span>
                <h2 className="text-2xl font-extrabold text-[#04273A] mb-3">
                  Sua experiência ajuda a melhorar o AgendaMed.
                </h2>
                <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed mb-4">
                  Conte como foi testar o aplicativo pelo formulário oficial. Por segurança,{' '}
                  <strong>não inclua dados de saúde identificáveis, receitas reais, senhas ou informações de terceiros</strong>.
                </p>
              </div>

              <div className="space-y-4">
                <a
                  href={BETA_LINKS.feedbackForm}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[52px] w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-[#F2785C] hover:bg-[#e36649] text-white text-base font-bold shadow-md shadow-[#F2785C]/25 transition-all"
                >
                  Enviar meu feedback
                  <ExternalLink className="w-4 h-4" />
                </a>

                <div className="pt-3 border-t border-slate-100 flex items-center gap-2.5 text-sm text-slate-700">
                  <Mail className="w-4 h-4 text-[#135E70] flex-shrink-0" />
                  <span>Suporte:</span>
                  <a
                    href={`mailto:${BETA_LINKS.supportEmail}`}
                    className="font-bold text-[#135E70] underline underline-offset-2 break-all"
                  >
                    {BETA_LINKS.supportEmail}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5.7 FAQ */}
        <section id="faq" className="py-16 sm:py-20 bg-white scroll-mt-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-8">
            <div className="text-center mb-10">
              <span className="inline-flex px-3 py-1 rounded-full bg-[#E4F5EF] text-[#135E70] text-xs font-bold uppercase tracking-wider mb-3">
                Dúvidas frequentes
              </span>
              <h2 className="text-3xl font-extrabold text-[#04273A]">Perguntas sobre o Programa Beta</h2>
            </div>

            <div className="space-y-3">
              {FAQS.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-2xl bg-[#F9FAFB] border border-slate-200/80 p-5 open:bg-white open:shadow-sm transition-all"
                >
                  <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-bold text-base text-[#04273A]">
                    <span>{item.q}</span>
                    <ChevronDown className="w-5 h-5 text-slate-400 group-open:rotate-180 transition-transform flex-shrink-0" />
                  </summary>
                  <p className="mt-3 text-sm sm:text-[15px] text-slate-600 leading-relaxed">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 5.8 RODAPÉ */}
      <footer className="bg-[#04273A] text-white py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img src={logoImg} alt="AgendaMed" className="w-9 h-9 rounded-xl object-contain bg-white p-0.5" />
              <span className="font-extrabold text-lg">AgendaMed</span>
            </div>
            <p className="text-sm text-[#CBE6EB]/90 leading-relaxed">
              Desenvolvido pela{' '}
              <a
                href={BETA_LINKS.companySite}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold hover:text-white"
              >
                MW Technology
              </a>
              . Organização do cuidado em família.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#CBE6EB]">Documentos Legais</h3>
            <div className="flex flex-col gap-2 text-sm text-slate-300">
              <a href={BETA_LINKS.privacy} className="hover:text-white underline underline-offset-2">
                Política de Privacidade
              </a>
              <a href={BETA_LINKS.terms} className="hover:text-white underline underline-offset-2">
                Termos de Uso
              </a>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#CBE6EB]">Contato</h3>
            <a
              href={`mailto:${BETA_LINKS.supportEmail}`}
              className="text-sm text-slate-200 hover:text-white underline underline-offset-2 break-all"
            >
              {BETA_LINKS.supportEmail}
            </a>
            <p className="text-xs text-slate-400 pt-2">
              © {new Date().getFullYear()} MW Technology. Todos os direitos reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
