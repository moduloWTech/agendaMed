import { useEffect } from 'react';

const documents = {
  privacy: {
    title: 'Política de Privacidade',
    sections: [
      ['Dados tratados', 'O AgendaMed usa dados de cadastro, como nome, e-mail e telefone, para identificar a conta e permitir o acesso. Os usuários podem registrar informações do paciente, medicamentos, doses, consultas e documentos. Esses registros podem conter dados sensíveis de saúde. O serviço também utiliza informações de sessão e, quando habilitadas, permissões e dados técnicos para enviar notificações.'],
      ['Finalidades', 'Usamos os dados para operar a conta, administrar o acesso de familiares e cuidadores, organizar a agenda, armazenar documentos, gerar relatórios e enviar lembretes. Também podemos tratar dados para prestar suporte, proteger o serviço e cumprir obrigações legais, conforme a hipótese legal aplicável a cada finalidade.'],
      ['Acesso e fornecedores', 'A equipe vinculada ao paciente pode acessar os registros conforme as permissões da família. Fornecedores de infraestrutura, armazenamento, autenticação e notificações processam dados conforme o serviço utilizado. Ao escolher entrar com Google, o AgendaMed recebe os dados necessários para autenticar a conta.'],
      ['Permissões do dispositivo', 'A câmera, a galeria e o seletor de arquivos são usados quando você decide anexar conteúdo. As notificações podem ser ativadas ou desativadas nas configurações do dispositivo.'],
      ['Conservação e segurança', 'Os dados são mantidos enquanto necessários às finalidades descritas, observadas as obrigações legais e as situações de conservação autorizadas pela LGPD. O AgendaMed usa HTTPS e controles de acesso por conta e equipe.'],
      ['Seus direitos', 'Você pode solicitar confirmação do tratamento, acesso, correção e informações sobre compartilhamento. Conforme o caso, também pode solicitar portabilidade, eliminação, anonimização ou bloqueio de dados, além de revogar o consentimento quando ele for a base do tratamento. Use o contato abaixo para encaminhar a solicitação à MW Technology.'],
    ],
  },
  terms: {
    title: 'Termos de Uso',
    sections: [
      ['O serviço', 'O AgendaMed, mantido pela MW Technology, ajuda a organizar medicamentos, consultas, documentos e lembretes de cuidado. Use os registros e lembretes como apoio à organização. Em caso de dúvidas sobre tratamento, doses ou horários, consulte o profissional de saúde responsável.'],
      ['Conta e equipe de cuidado', 'Mantenha seus dados de cadastro atualizados e proteja suas credenciais. Convide apenas pessoas autorizadas a participar do cuidado e revise os acessos da equipe quando necessário. Cadastre dados de terceiros somente quando estiver autorizado a fazê-lo.'],
      ['Registros e lembretes', 'Confira os dados cadastrados com a prescrição e as orientações da equipe de saúde. A entrega de lembretes depende das permissões, da configuração do dispositivo e, quando aplicável, da conexão com a internet. Acompanhe os horários pelos meios indicados pela equipe de saúde.'],
      ['Uso da plataforma', 'Use o serviço para fins lícitos e respeite a privacidade das demais pessoas. Preserve a segurança das contas e acesse apenas dados e recursos para os quais você tem autorização.'],
      ['Planos e privacidade', 'Os recursos disponíveis dependem do plano apresentado na sua conta. Consulte as condições exibidas antes de contratar. A Política de Privacidade descreve como o AgendaMed trata dados pessoais.'],
    ],
  },
} as const;

export function LegalScreen({ documentType }: { documentType: keyof typeof documents }) {
  const { title, sections } = documents[documentType];
  const isPrivacy = documentType === 'privacy';

  useEffect(() => {
    document.title = `${title} | AgendaMed`;
  }, [title]);

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-900 sm:px-8 sm:py-16">
      <article className="mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-10">
        <a href="/" className="font-semibold text-teal-800 underline">AgendaMed</a>
        <h1 className="mb-8 mt-4 text-3xl font-bold sm:text-4xl">{title}</h1>
        {sections.map(([heading, body]) => (
          <section key={heading} className="mb-6">
            <h2 className="mb-2 text-lg font-semibold">{heading}</h2>
            <p className="leading-relaxed text-slate-700">{body}</p>
          </section>
        ))}
        <section className="mb-6">
          <h2 className="mb-2 text-lg font-semibold">Contato</h2>
          <a className="break-all text-teal-800 underline" href="mailto:contato.moduloweb@gmail.com">
            contato.moduloweb@gmail.com
          </a>
        </section>
        <a className="font-semibold text-teal-800 underline" href={isPrivacy ? '/termos' : '/privacidade'}>
          {isPrivacy ? 'Termos de Uso' : 'Política de Privacidade'}
        </a>
      </article>
    </main>
  );
}
