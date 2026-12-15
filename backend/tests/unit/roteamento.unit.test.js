import { describe, expect, it } from 'vitest';
import { ESTADOS } from '../../src/modules/atendimentos/estados.js';
import {
  calcularPrioridade,
  CATEGORIAS,
  decidirRoteamento,
  detectarSinaisDeRisco,
  MOTIVOS_ROTEAMENTO,
  PRIORIDADES,
  validarRespostaIA,
} from '../../src/modules/roteamento/index.js';

const SETORES_ATIVOS = [
  {
    id: 'setor-fin',
    codigo: 'financeiro',
    departamento_id: 'depto-fin',
    ativo: true,
    departamento_ativo: true,
  },
  {
    id: 'setor-sup',
    codigo: 'suporte_tecnico',
    departamento_id: 'depto-sup',
    ativo: true,
    departamento_ativo: true,
  },
  {
    id: 'setor-com',
    codigo: 'comercial',
    departamento_id: 'depto-com',
    ativo: true,
    departamento_ativo: true,
  },
  {
    id: 'setor-log',
    codigo: 'logistica',
    departamento_id: 'depto-log',
    ativo: false,
    departamento_ativo: true,
  },
  {
    id: 'setor-inativo-depto',
    codigo: 'ouvidoria',
    departamento_id: 'depto-inativo',
    ativo: true,
    departamento_ativo: false,
  },
];

describe('validarRespostaIA', () => {
  it('aceita resposta válida e faz trim no assunto', () => {
    const res = validarRespostaIA({
      setor: 'financeiro',
      categoria: 'solicitacao',
      reclamacao: true,
      risco: false,
      assunto: '  cobrança duplicada  ',
    });

    expect(res).toEqual({
      valido: true,
      dados: {
        setor: 'financeiro',
        categoria: 'solicitacao',
        reclamacao: true,
        risco: false,
        assunto: 'cobrança duplicada',
      },
    });
  });

  it('suporta setores dinâmicos e sempre aceita revisao', () => {
    const setoresCustom = ['cobranca_vip'];
    expect(
      validarRespostaIA(
        {
          setor: 'cobranca_vip',
          categoria: 'problema',
          reclamacao: false,
          risco: false,
          assunto: 'Dúvida sobre boleto',
        },
        setoresCustom
      ).valido
    ).toBe(true);

    expect(
      validarRespostaIA(
        {
          setor: 'revisao',
          categoria: 'informacao',
          reclamacao: false,
          risco: false,
          assunto: 'Assunto ambíguo',
        },
        setoresCustom
      ).valido
    ).toBe(true);

    expect(
      validarRespostaIA(
        {
          setor: 'financeiro',
          categoria: 'informacao',
          reclamacao: false,
          risco: false,
          assunto: 'Fora da lista custom',
        },
        setoresCustom
      ).valido
    ).toBe(false);
  });

  it('rejeita assunto curto/longo, categoria inválida, tipos errados, campos extras e payload malformado', () => {
    expect(
      validarRespostaIA({
        setor: 'financeiro',
        categoria: 'solicitacao',
        reclamacao: true,
        risco: false,
        assunto: '  ab  ',
      }).valido
    ).toBe(false);

    expect(
      validarRespostaIA({
        setor: 'financeiro',
        categoria: 'solicitacao',
        reclamacao: true,
        risco: false,
        assunto: 'a'.repeat(121),
      }).valido
    ).toBe(false);

    expect(
      validarRespostaIA({
        setor: 'financeiro',
        categoria: 'reclamacao',
        reclamacao: true,
        risco: false,
        assunto: 'Categoria antiga não aceita',
      }).valido
    ).toBe(false);

    expect(
      validarRespostaIA({
        setor: 'financeiro',
        categoria: 'solicitacao',
        reclamacao: 'sim',
        risco: false,
        assunto: 'Tipo inválido',
      }).valido
    ).toBe(false);

    const extra = validarRespostaIA({
      setor: 'financeiro',
      categoria: 'solicitacao',
      reclamacao: true,
      risco: false,
      assunto: 'Cobrança duplicada',
      prioridade: 'alta',
    });
    expect(extra.valido).toBe(false);

    expect(validarRespostaIA(null).valido).toBe(false);
    expect(validarRespostaIA('texto').valido).toBe(false);
  });
});

describe('detectarSinaisDeRisco', () => {
  it('detecta ameaça jurídica, fraude, vazamento de dados e risco à segurança sem depender de acentos/caixa', () => {
    expect(detectarSinaisDeRisco('Vou acionar a JUSTIÇA e o Procon!')).toEqual({
      detectado: true,
      termosEncontrados: ['justica', 'procon'],
    });

    expect(detectarSinaisDeRisco('Suspeita de fraude, clonaram meu cartão')).toEqual({
      detectado: true,
      termosEncontrados: ['fraude', 'cartao_clonado'],
    });

    expect(detectarSinaisDeRisco('Houve vazamento de dados pessoais, LGPD!')).toEqual({
      detectado: true,
      termosEncontrados: ['vazamento', 'lgpd'],
    });

    expect(detectarSinaisDeRisco('Minha conta foi hackeada ontem')).toEqual({
      detectado: true,
      termosEncontrados: ['hackeado'],
    });
  });

  it('retorna falso para mensagens normais e entradas vazias/não-string', () => {
    expect(
      detectarSinaisDeRisco('Fui cobrado duas vezes na fatura deste mês.')
    ).toEqual({ detectado: false, termosEncontrados: [] });

    expect(detectarSinaisDeRisco('')).toEqual({
      detectado: false,
      termosEncontrados: [],
    });

    expect(detectarSinaisDeRisco(null)).toEqual({
      detectado: false,
      termosEncontrados: [],
    });
  });
});

describe('calcularPrioridade', () => {
  it('cobre todas as combinações da tabela determinística', () => {
    // Qualquer categoria + risco = urgente
    for (const categoria of CATEGORIAS) {
      expect(calcularPrioridade({ categoria, reclamacao: true, risco: true })).toBe(
        PRIORIDADES.URGENTE
      );
      expect(calcularPrioridade({ categoria, reclamacao: false, risco: true })).toBe(
        PRIORIDADES.URGENTE
      );
    }

    // Sem risco
    expect(
      calcularPrioridade({ categoria: 'problema', reclamacao: true, risco: false })
    ).toBe(PRIORIDADES.ALTA);
    expect(
      calcularPrioridade({ categoria: 'solicitacao', reclamacao: true, risco: false })
    ).toBe(PRIORIDADES.ALTA);
    expect(
      calcularPrioridade({ categoria: 'problema', reclamacao: false, risco: false })
    ).toBe(PRIORIDADES.NORMAL);
    expect(
      calcularPrioridade({ categoria: 'solicitacao', reclamacao: false, risco: false })
    ).toBe(PRIORIDADES.NORMAL);
    expect(
      calcularPrioridade({ categoria: 'informacao', reclamacao: true, risco: false })
    ).toBe(PRIORIDADES.NORMAL);
    expect(
      calcularPrioridade({ categoria: 'informacao', reclamacao: false, risco: false })
    ).toBe(PRIORIDADES.BAIXA);
    expect(
      calcularPrioridade({ categoria: 'sugestao', reclamacao: true, risco: false })
    ).toBe(PRIORIDADES.NORMAL);
    expect(
      calcularPrioridade({ categoria: 'sugestao', reclamacao: false, risco: false })
    ).toBe(PRIORIDADES.BAIXA);
  });

  it('lança erro para categoria desconhecida', () => {
    expect(() =>
      calcularPrioridade({ categoria: 'desconhecida', reclamacao: false, risco: false })
    ).toThrow(RangeError);
  });
});

describe('decidirRoteamento', () => {
  it('envia para EM_REVISAO com prioridade urgente quando risco vem da IA', () => {
    const res = decidirRoteamento({
      respostaIA: {
        setor: 'financeiro',
        categoria: 'problema',
        reclamacao: true,
        risco: true,
        assunto: 'Ameaça de ação judicial',
      },
      mensagem: 'Vou falar com meu departamento jurídico.',
      setoresAtivos: SETORES_ATIVOS,
      modoSombra: false,
    });

    expect(res).toMatchObject({
      destino: ESTADOS.EM_REVISAO,
      motivo: MOTIVOS_ROTEAMENTO.RISCO_DETECTADO,
      prioridade: PRIORIDADES.URGENTE,
      setorId: null,
      departamentoId: null,
      detalhesRisco: { riscoIA: true, termosCodigo: [] },
    });
  });

  it('reforça detecção de risco pelo código mesmo quando IA retorna risco=false (RN-06)', () => {
    const res = decidirRoteamento({
      respostaIA: {
        setor: 'financeiro',
        categoria: 'informacao',
        reclamacao: false,
        risco: false,
        assunto: 'Contestação de cobrança',
      },
      mensagem: 'Vou acionar a justiça se não resolverem hoje!',
      setoresAtivos: SETORES_ATIVOS,
      modoSombra: false,
    });

    expect(res.destino).toBe(ESTADOS.EM_REVISAO);
    expect(res.motivo).toBe(MOTIVOS_ROTEAMENTO.RISCO_DETECTADO);
    expect(res.prioridade).toBe(PRIORIDADES.URGENTE);
    expect(res.detalhesRisco).toEqual({
      riscoIA: false,
      termosCodigo: ['justica'],
    });
  });

  it('envia para EM_REVISAO quando setor sugerido é revisao (RN-04, RN-05, RN-12)', () => {
    const res = decidirRoteamento({
      respostaIA: {
        setor: 'revisao',
        categoria: 'informacao',
        reclamacao: false,
        risco: false,
        assunto: 'Mensagem ambígua sem contexto',
      },
      mensagem: 'Oi, preciso de ajuda.',
      setoresAtivos: SETORES_ATIVOS,
      modoSombra: false,
    });

    expect(res).toMatchObject({
      destino: ESTADOS.EM_REVISAO,
      motivo: MOTIVOS_ROTEAMENTO.SETOR_REVISAO,
      prioridade: PRIORIDADES.BAIXA,
      setorId: null,
      departamentoId: null,
    });
  });

  it('envia para EM_REVISAO quando setor ou departamento está inativo ou inexistente (RN-03)', () => {
    const setorInativo = decidirRoteamento({
      respostaIA: {
        setor: 'logistica',
        categoria: 'problema',
        reclamacao: true,
        risco: false,
        assunto: 'Pedido atrasado',
      },
      mensagem: 'Meu pedido ainda não chegou.',
      setoresAtivos: SETORES_ATIVOS,
      modoSombra: false,
    });
    expect(setorInativo).toMatchObject({
      destino: ESTADOS.EM_REVISAO,
      motivo: MOTIVOS_ROTEAMENTO.SETOR_INDISPONIVEL,
      prioridade: PRIORIDADES.ALTA,
    });

    const deptoInativo = decidirRoteamento({
      respostaIA: {
        setor: 'ouvidoria',
        categoria: 'sugestao',
        reclamacao: false,
        risco: false,
        assunto: 'Sugestão de melhoria',
      },
      mensagem: 'Gostaria de sugerir uma melhoria no atendimento.',
      setoresAtivos: SETORES_ATIVOS,
      modoSombra: false,
    });
    expect(deptoInativo.motivo).toBe(MOTIVOS_ROTEAMENTO.SETOR_INDISPONIVEL);

    const setorDesconhecido = decidirRoteamento({
      respostaIA: {
        setor: 'inexistente',
        categoria: 'informacao',
        reclamacao: false,
        risco: false,
        assunto: 'Consulta geral',
      },
      mensagem: 'Quero saber o horário de funcionamento.',
      setoresAtivos: SETORES_ATIVOS,
      modoSombra: false,
    });
    expect(setorDesconhecido.motivo).toBe(MOTIVOS_ROTEAMENTO.SETOR_INDISPONIVEL);
  });

  it('em modo sombra envia para EM_REVISAO preservando setorId, departamentoId e classificação', () => {
    const res = decidirRoteamento({
      respostaIA: {
        setor: 'financeiro',
        categoria: 'solicitacao',
        reclamacao: true,
        risco: false,
        assunto: 'cobrança duplicada',
      },
      mensagem: 'Fui cobrado duas vezes este mês.',
      setoresAtivos: SETORES_ATIVOS,
    });

    expect(res).toMatchObject({
      destino: ESTADOS.EM_REVISAO,
      motivo: MOTIVOS_ROTEAMENTO.MODO_SOMBRA,
      prioridade: PRIORIDADES.ALTA,
      setorId: 'setor-fin',
      departamentoId: 'depto-fin',
      classificacao: {
        setor: 'financeiro',
        categoria: 'solicitacao',
        reclamacao: true,
        prioridade: 'alta',
        assunto: 'cobrança duplicada',
      },
    });
  });

  it('respeita lista parcial de setores automáticos quando modo sombra está desligado', () => {
    const bloqueado = decidirRoteamento({
      respostaIA: {
        setor: 'comercial',
        categoria: 'solicitacao',
        reclamacao: false,
        risco: false,
        assunto: 'Mudança de plano',
      },
      mensagem: 'Quero fazer upgrade do meu plano.',
      setoresAtivos: SETORES_ATIVOS,
      modoSombra: false,
      setoresAutomaticos: ['financeiro'],
    });
    expect(bloqueado.destino).toBe(ESTADOS.EM_REVISAO);
    expect(bloqueado.motivo).toBe(MOTIVOS_ROTEAMENTO.MODO_SOMBRA);

    const liberado = decidirRoteamento({
      respostaIA: {
        setor: 'financeiro',
        categoria: 'solicitacao',
        reclamacao: true,
        risco: false,
        assunto: 'cobrança duplicada',
      },
      mensagem: 'Fui cobrado duas vezes este mês.',
      setoresAtivos: SETORES_ATIVOS,
      modoSombra: false,
      setoresAutomaticos: ['financeiro'],
    });
    expect(liberado).toMatchObject({
      destino: ESTADOS.ENCAMINHADO,
      motivo: MOTIVOS_ROTEAMENTO.ENCAMINHAMENTO_AUTOMATICO,
      prioridade: PRIORIDADES.ALTA,
      setorId: 'setor-fin',
      departamentoId: 'depto-fin',
    });
  });

  it('encaminha automaticamente todos os setores ativos quando modoSombra=false e setoresAutomaticos=null', () => {
    const res = decidirRoteamento({
      respostaIA: {
        setor: 'suporte_tecnico',
        categoria: 'problema',
        reclamacao: false,
        risco: false,
        assunto: 'Erro ao entrar na conta',
      },
      mensagem: 'Não consigo entrar na minha conta.',
      setoresAtivos: SETORES_ATIVOS,
      modoSombra: false,
    });

    expect(res).toMatchObject({
      destino: ESTADOS.ENCAMINHADO,
      motivo: MOTIVOS_ROTEAMENTO.ENCAMINHAMENTO_AUTOMATICO,
      prioridade: PRIORIDADES.NORMAL,
      setorId: 'setor-sup',
      departamentoId: 'depto-sup',
    });
  });
});

