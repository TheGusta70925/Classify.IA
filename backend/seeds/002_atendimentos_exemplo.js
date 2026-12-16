/**
 * Populates idempotent sample atendimentos across all seeded sectors
 * (Financeiro, Suporte Técnico, Comercial, Logística).
 *
 * @param {import('knex').Knex} knex
 */
export async function seed(knex) {
  const setores = await knex('setores').select('id', 'codigo', 'departamento_id');
  const setorPorCodigo = new Map(setores.map((s) => [s.codigo, s]));

  const usuarios = await knex('usuarios').select('id', 'email');
  const usuarioPorEmail = new Map(usuarios.map((u) => [u.email, u.id]));

  const agora = Date.now();
  const horasAtras = (horas) => new Date(agora - horas * 60 * 60 * 1000);

  const exemplos = [
    // Financeiro (4 atendimentos)
    {
      protocolo: 'ATD-SEEDFIN00001',
      idempotency_key: '11111111-1111-4111-8111-111111110001',
      nome: 'Carlos Mendes',
      email: 'carlos.mendes@exemplo.com',
      mensagem: 'Olá! Gostaria de verificar a segunda via da fatura de dezembro, pois não encontrei o boleto no meu e-mail.',
      status: 'EM_ATENDIMENTO',
      assunto: 'Segunda via de fatura e boleto',
      prioridade: 'normal',
      setorCodigo: 'financeiro',
      categoria: 'solicitacao',
      reclamacao: false,
      risco: false,
      responsavelEmail: 'atendente.financeiro@classify.local',
      criado_em: horasAtras(2),
    },
    {
      protocolo: 'ATD-SEEDFIN00002',
      idempotency_key: '11111111-1111-4111-8111-111111110002',
      nome: 'Mariana Souza',
      email: 'mariana.souza@exemplo.com',
      mensagem: 'Fui cobrada duas vezes pela mesma mensalidade no cartão de crédito e preciso de estorno urgente.',
      status: 'ENCAMINHADO',
      assunto: 'Cobrança duplicada no cartão',
      prioridade: 'urgente',
      setorCodigo: 'financeiro',
      categoria: 'problema',
      reclamacao: true,
      risco: true,
      responsavelEmail: null,
      criado_em: horasAtras(5),
    },
    {
      protocolo: 'ATD-SEEDFIN00003',
      idempotency_key: '11111111-1111-4111-8111-111111110003',
      nome: 'Pedro Henrique',
      email: 'pedro.henrique@exemplo.com',
      mensagem: 'Preciso alterar o endereço de cobrança e atualizar os dados fiscais da nota emitida.',
      status: 'EM_REVISAO',
      assunto: 'Alteração de dados de cobrança',
      prioridade: 'normal',
      setorCodigo: 'financeiro',
      categoria: 'solicitacao',
      reclamacao: false,
      risco: false,
      responsavelEmail: null,
      criado_em: horasAtras(28),
    },
    {
      protocolo: 'ATD-SEEDFIN00004',
      idempotency_key: '11111111-1111-4111-8111-111111110004',
      nome: 'Beatriz Almeida',
      email: 'beatriz.almeida@exemplo.com',
      mensagem: 'Quais são as formas de pagamento aceitas para renovação anual com desconto à vista?',
      status: 'RESOLVIDO',
      assunto: 'Dúvida sobre pagamento anual',
      prioridade: 'baixa',
      setorCodigo: 'financeiro',
      categoria: 'informacao',
      reclamacao: false,
      risco: false,
      responsavelEmail: 'atendente.financeiro@classify.local',
      criado_em: horasAtras(74),
    },

    // Suporte Técnico (4 atendimentos)
    {
      protocolo: 'ATD-SEEDSUP00001',
      idempotency_key: '22222222-2222-4222-8222-222222220001',
      nome: 'Ana Paula',
      email: 'ana.paula@exemplo.com',
      mensagem: 'Ao tentar emitir o relatório mensal aparece erro 500 na tela e o download é interrompido.',
      status: 'ENCAMINHADO',
      assunto: 'Erro 500 ao exportar relatório',
      prioridade: 'alta',
      setorCodigo: 'suporte_tecnico',
      categoria: 'problema',
      reclamacao: true,
      risco: false,
      responsavelEmail: null,
      criado_em: horasAtras(1),
    },
    {
      protocolo: 'ATD-SEEDSUP00002',
      idempotency_key: '22222222-2222-4222-8222-222222220002',
      nome: 'Rafael Costa',
      email: 'rafael.costa@exemplo.com',
      mensagem: 'Não consigo acessar o painel administrativo após ativar a autenticação em duas etapas.',
      status: 'EM_ATENDIMENTO',
      assunto: 'Bloqueio de acesso após 2FA',
      prioridade: 'alta',
      setorCodigo: 'suporte_tecnico',
      categoria: 'problema',
      reclamacao: false,
      risco: false,
      responsavelEmail: 'atendente.suporte@classify.local',
      criado_em: horasAtras(18),
    },
    {
      protocolo: 'ATD-SEEDSUP00003',
      idempotency_key: '22222222-2222-4222-8222-222222220003',
      nome: 'Juliana Ribeiro',
      email: 'juliana.ribeiro@exemplo.com',
      mensagem: 'Sugiro adicionar atalhos de teclado na fila de atendimentos para agilizar a navegação.',
      status: 'EM_REVISAO',
      assunto: 'Sugestão de atalhos de teclado',
      prioridade: 'baixa',
      setorCodigo: 'suporte_tecnico',
      categoria: 'sugestao',
      reclamacao: false,
      risco: false,
      responsavelEmail: null,
      criado_em: horasAtras(48),
    },
    {
      protocolo: 'ATD-SEEDSUP00004',
      idempotency_key: '22222222-2222-4222-8222-222222220004',
      nome: 'Lucas Ferreira',
      email: 'lucas.ferreira@exemplo.com',
      mensagem: 'Minha senha foi redefinida e consegui voltar a acessar normalmente o painel da equipe.',
      status: 'RESOLVIDO',
      assunto: 'Redefinição de senha concluída',
      prioridade: 'normal',
      setorCodigo: 'suporte_tecnico',
      categoria: 'solicitacao',
      reclamacao: false,
      risco: false,
      responsavelEmail: 'atendente.suporte@classify.local',
      criado_em: horasAtras(96),
    },

    // Comercial (2 atendimentos)
    {
      protocolo: 'ATD-SEEDCOM00001',
      idempotency_key: '33333333-3333-4333-8333-333333330001',
      nome: 'Fernanda Lima',
      email: 'fernanda.lima@exemplo.com',
      mensagem: 'Gostaríamos de ampliar nosso plano atual para 25 atendentes e saber os valores corporativos.',
      status: 'ENCAMINHADO',
      assunto: 'Upgrade para plano corporativo',
      prioridade: 'normal',
      setorCodigo: 'comercial',
      categoria: 'solicitacao',
      reclamacao: false,
      risco: false,
      responsavelEmail: null,
      criado_em: horasAtras(10),
    },
    {
      protocolo: 'ATD-SEEDCOM00002',
      idempotency_key: '33333333-3333-4333-8333-333333330002',
      nome: 'Gustavo Rocha',
      email: 'gustavo.rocha@exemplo.com',
      mensagem: 'Solicito proposta comercial detalhada para integração via API na nossa operação.',
      status: 'RESOLVIDO',
      assunto: 'Proposta comercial com API',
      prioridade: 'normal',
      setorCodigo: 'comercial',
      categoria: 'informacao',
      reclamacao: false,
      risco: false,
      responsavelEmail: null,
      criado_em: horasAtras(120),
    },

    // Logística (2 atendimentos)
    {
      protocolo: 'ATD-SEEDLOG00001',
      idempotency_key: '44444444-4444-4444-8444-444444440001',
      nome: 'Camila Martins',
      email: 'camila.martins@exemplo.com',
      mensagem: 'Meu pedido está parado na transportadora há cinco dias além do prazo informado na compra.',
      status: 'EM_REVISAO',
      assunto: 'Atraso na entrega do pedido',
      prioridade: 'alta',
      setorCodigo: 'logistica',
      categoria: 'problema',
      reclamacao: true,
      risco: false,
      responsavelEmail: null,
      criado_em: horasAtras(36),
    },
    {
      protocolo: 'ATD-SEEDLOG00002',
      idempotency_key: '44444444-4444-4444-8444-444444440002',
      nome: 'Thiago Nunes',
      email: 'thiago.nunes@exemplo.com',
      mensagem: 'Recebi o código de rastreamento atualizado e a entrega foi confirmada no endereço.',
      status: 'RESOLVIDO',
      assunto: 'Rastreamento e entrega confirmada',
      prioridade: 'baixa',
      setorCodigo: 'logistica',
      categoria: 'informacao',
      reclamacao: false,
      risco: false,
      responsavelEmail: null,
      criado_em: horasAtras(132),
    },
  ];

  for (const item of exemplos) {
    const setor = setorPorCodigo.get(item.setorCodigo);
    if (!setor) continue;

    const responsavelId = item.responsavelEmail
      ? usuarioPorEmail.get(item.responsavelEmail) ?? null
      : null;

    const [inserido] = await knex('atendimentos')
      .insert({
        protocolo: item.protocolo,
        idempotency_key: item.idempotency_key,
        nome: item.nome,
        email: item.email,
        canal: 'CHAT',
        mensagem: item.mensagem,
        status: item.status,
        assunto: item.assunto,
        prioridade: item.prioridade,
        setor_id: setor.id,
        categoria: item.categoria,
        reclamacao: item.reclamacao,
        departamento_id: setor.departamento_id,
        responsavel_id: responsavelId,
        versao: 1,
        criado_em: item.criado_em,
        atualizado_em: item.criado_em,
      })
      .onConflict('protocolo')
      .ignore()
      .returning(['id', 'protocolo', 'criado_em']);

    if (!inserido) continue;

    await knex('classificacoes').insert({
      atendimento_id: inserido.id,
      resposta: {
        setor: item.setorCodigo,
        categoria: item.categoria,
        reclamacao: item.reclamacao,
        risco: item.risco,
        assunto: item.assunto,
      },
      modelo: 'gemini-2.5-flash',
      versao_prompt: 'v1',
      duracao_ms: 420,
      criado_em: inserido.criado_em,
    });

    await knex('eventos').insert({
      atendimento_id: inserido.id,
      tipo: 'ATENDIMENTO_CRIADO',
      autor_tipo: 'cliente',
      dados: { protocolo: inserido.protocolo, canal: 'CHAT' },
      criado_em: inserido.criado_em,
    });
  }
}

