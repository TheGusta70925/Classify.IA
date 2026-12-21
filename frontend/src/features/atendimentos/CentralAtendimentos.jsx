import { useEffect, useMemo, useState } from 'react';
import {
  AlertaErro,
  Carregando,
  FilaVazia,
} from '../../components/EstadoLista.jsx';
import PrioridadeBadge from '../../components/PrioridadeBadge.jsx';
import {
  assumirAtendimento,
  detalharAtendimento,
  devolverAtendimento,
  listarAtendimentos,
  listarSetoresAtivos,
  resolverAtendimento,
  responderAtendimento,
  revisarAtendimento,
} from '../../services/atendimentos.service.js';
import { formatarTempoEspera } from '../../utils/tempo.js';

const CATEGORIAS = [
  { valor: 'problema', rotulo: 'Problema' },
  { valor: 'solicitacao', rotulo: 'Solicitação' },
  { valor: 'informacao', rotulo: 'Informação' },
  { valor: 'sugestao', rotulo: 'Sugestão' },
];

const FILTROS_POR_PERFIL = {
  revisor: [
    { id: 'TODAS', rotulo: 'Todas', statuses: ['EM_REVISAO', 'AGUARDANDO_IA'] },
    { id: 'EM_REVISAO', rotulo: 'Em revisão', statuses: ['EM_REVISAO'] },
    { id: 'AGUARDANDO_IA', rotulo: 'Aguardando IA', statuses: ['AGUARDANDO_IA'] },
  ],
  atendente: [
    { id: 'TODAS', rotulo: 'Todas', statuses: ['ENCAMINHADO', 'EM_ATENDIMENTO', 'RESOLVIDO'] },
    { id: 'EM_ATENDIMENTO', rotulo: 'Em andamento', statuses: ['EM_ATENDIMENTO'] },
    { id: 'ENCAMINHADO', rotulo: 'Encaminhados', statuses: ['ENCAMINHADO'] },
    { id: 'RESOLVIDO', rotulo: 'Resolvidos', statuses: ['RESOLVIDO'] },
  ],
  padrao: [
    { id: 'TODAS', rotulo: 'Todas', statuses: null },
    { id: 'EM_ATENDIMENTO', rotulo: 'Em andamento', statuses: ['EM_ATENDIMENTO'] },
    {
      id: 'PENDENTES',
      rotulo: 'Pendentes',
      statuses: ['RECEBIDO', 'CLASSIFICANDO', 'AGUARDANDO_IA', 'EM_REVISAO', 'ENCAMINHADO'],
    },
    { id: 'RESOLVIDO', rotulo: 'Resolvidos', statuses: ['RESOLVIDO'] },
  ],
};

const ESTILOS_STATUS_PILL = {
  RECEBIDO: { rotulo: 'Recebido', pill: 'bg-slate-100 text-slate-700', dot: '#64748B' },
  CLASSIFICANDO: { rotulo: 'Classificando', pill: 'bg-indigo-50 text-indigo-700', dot: '#4F46E5' },
  AGUARDANDO_IA: { rotulo: 'Aguardando IA', pill: 'bg-amber-50 text-amber-800', dot: '#D97706' },
  EM_REVISAO: { rotulo: 'Em revisão', pill: 'bg-rose-50 text-rose-800', dot: '#BE185D' },
  ENCAMINHADO: { rotulo: 'Encaminhado', pill: 'bg-blue-50 text-blue-700', dot: '#2563EB' },
  EM_ATENDIMENTO: { rotulo: 'Em andamento', pill: 'bg-amber-50 text-amber-800', dot: '#D97706' },
  RESOLVIDO: { rotulo: 'Resolvido', pill: 'bg-emerald-50 text-emerald-700', dot: '#16A34A' },
  DESCARTADO: { rotulo: 'Descartado', pill: 'bg-zinc-100 text-zinc-700', dot: '#71717A' },
};

function obterIniciais(nome) {
  const partes = String(nome || 'CL').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'CL';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

function formatarHora(dataIso) {
  if (!dataIso) return '—';
  return new Date(dataIso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function StatusPill({ status }) {
  const st = ESTILOS_STATUS_PILL[status] || {
    rotulo: status,
    pill: 'bg-slate-100 text-slate-700',
    dot: '#64748B',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st.pill}`}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: st.dot }} />
      {st.rotulo}
    </span>
  );
}

export default function CentralAtendimentos({ usuario, buscaGlobal = '', refreshKey = 0 }) {
  const filtrosPerfil = FILTROS_POR_PERFIL[usuario.perfil] || FILTROS_POR_PERFIL.padrao;
  const statusesPermitidosBase = filtrosPerfil[0].statuses;

  const [itens, setItens] = useState([]);
  const [setores, setSetores] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroId, setFiltroId] = useState('TODAS');
  const [busca, setBusca] = useState('');

  const [selecionadoId, setSelecionadoId] = useState(null);
  const [detalhe, setDetalhe] = useState(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);

  const [setorId, setSetorId] = useState('');
  const [categoria, setCategoria] = useState('solicitacao');
  const [reclamacao, setReclamacao] = useState(false);
  const [justificativa, setJustificativa] = useState('');
  const [motivoDevolucao, setMotivoDevolucao] = useState('');
  const [resposta, setResposta] = useState('');
  const [enviandoResposta, setEnviandoResposta] = useState(false);
  const [menuOpcoesAberto, setMenuOpcoesAberto] = useState(false);
  const [painelAcao, setPainelAcao] = useState(null);
  const [acaoErro, setAcaoErro] = useState('');
  const [processando, setProcessando] = useState(false);

  const setorPorId = useMemo(
    () => new Map(setores.map((s) => [s.id, s])),
    [setores]
  );

  async function carregarFila({ recarregarDetalhe = false } = {}) {
    setCarregando(true);
    setErro('');
    try {
      const [listaRes, setoresRes] = await Promise.all([
        listarAtendimentos({ limite: 100 }),
        listarSetoresAtivos(),
      ]);

      const todos = listaRes.itens || [];
      const setoresCarregados = setoresRes.itens || [];
      const filtradosPorFuncao = statusesPermitidosBase
        ? todos.filter((i) => statusesPermitidosBase.includes(i.status))
        : todos;

      setItens(filtradosPorFuncao);
      setSetores(setoresCarregados);

      if (filtradosPorFuncao.length > 0) {
        const aindaExiste = filtradosPorFuncao.some((i) => i.id === selecionadoId);
        if (aindaExiste) {
          if (recarregarDetalhe) {
            await carregarDetalhe(selecionadoId, setoresCarregados);
          }
        } else {
          setSelecionadoId(filtradosPorFuncao[0].id);
        }
      } else {
        setSelecionadoId(null);
        setDetalhe(null);
      }
    } catch (err) {
      setErro(err.mensagem || 'Erro ao carregar os atendimentos.');
    } finally {
      setCarregando(false);
    }
  }

  async function carregarDetalhe(id, setoresLista = setores) {
    if (!id) return;
    setCarregandoDetalhe(true);
    setAcaoErro('');
    try {
      const data = await detalharAtendimento(id);
      setDetalhe(data);

      const sugestao = data.ultima_classificacao?.resposta;
      const setorSugerido = setoresLista.find(
        (s) => s.id === data.setor_id || s.codigo === sugestao?.setor
      );
      setSetorId(setorSugerido?.id || setoresLista[0]?.id || '');
      setCategoria(data.categoria || sugestao?.categoria || 'solicitacao');
      setReclamacao(Boolean(data.reclamacao ?? sugestao?.reclamacao ?? false));
      setJustificativa('');
      setMotivoDevolucao('');
      setResposta('');
      setMenuOpcoesAberto(false);
      setPainelAcao(null);
    } catch (err) {
      setAcaoErro(err.mensagem || 'Erro ao carregar os detalhes do atendimento.');
    } finally {
      setCarregandoDetalhe(false);
    }
  }

  useEffect(() => {
    carregarFila({ recarregarDetalhe: refreshKey > 0 });
  }, [usuario.perfil, refreshKey]);

  useEffect(() => {
    if (selecionadoId) {
      carregarDetalhe(selecionadoId);
    }
  }, [selecionadoId]);

  async function executarAcao(fn, recarregarDetalheAtual = false) {
    setProcessando(true);
    setAcaoErro('');
    try {
      await fn();
      await carregarFila();
      if (recarregarDetalheAtual && detalhe?.id) {
        await carregarDetalhe(detalhe.id);
      }
    } catch (err) {
      setAcaoErro(err.mensagem || 'Não foi possível concluir a ação.');
      if (err.status === 409) await carregarFila();
    } finally {
      setProcessando(false);
    }
  }

  async function handleConfirmarIA() {
    if (!detalhe) return;
    const sugestao = detalhe.ultima_classificacao?.resposta;
    const setorSugerido = setores.find((s) => s.codigo === sugestao?.setor);
    if (!sugestao || !setorSugerido) {
      setAcaoErro(
        'A sugestão da IA não aponta para um setor ativo; escolha o setor abaixo e informe uma justificativa.'
      );
      return;
    }

    await executarAcao(() =>
      revisarAtendimento(detalhe.id, {
        acao: 'encaminhar',
        versao: detalhe.versao,
        setor_id: setorSugerido.id,
        categoria: sugestao.categoria,
        reclamacao: Boolean(sugestao.reclamacao),
      })
    );
  }

  async function handleEnviarResposta(e) {
    e.preventDefault();
    const texto = resposta.trim();
    if (!detalhe || !texto || enviandoResposta) return;

    setEnviandoResposta(true);
    setAcaoErro('');
    try {
      const evento = await responderAtendimento(detalhe.id, texto);
      setDetalhe((prev) =>
        prev
          ? {
              ...prev,
              atualizado_em: evento.criado_em,
              eventos: [...(prev.eventos || []), evento],
            }
          : prev
      );
      setResposta('');
    } catch (err) {
      setAcaoErro(err.mensagem || 'Não foi possível enviar a resposta.');
    } finally {
      setEnviandoResposta(false);
    }
  }

  const filtrados = useMemo(() => {
    const filtroAtivo = filtrosPerfil.find((f) => f.id === filtroId) || filtrosPerfil[0];
    const termo = (busca || buscaGlobal).trim().toLowerCase();

    return itens.filter((item) => {
      if (filtroAtivo.statuses && !filtroAtivo.statuses.includes(item.status)) {
        return false;
      }
      if (!termo) return true;
      return (
        (item.nome || '').toLowerCase().includes(termo) ||
        (item.protocolo || '').toLowerCase().includes(termo) ||
        (item.assunto || '').toLowerCase().includes(termo)
      );
    });
  }, [itens, filtrosPerfil, filtroId, busca, buscaGlobal]);

  if (carregando) {
    return <Carregando mensagem="Carregando conversas..." />;
  }

  if (erro) {
    return <AlertaErro mensagem={erro} onTentarNovamente={() => carregarFila({ recarregarDetalhe: true })} />;
  }

  if (itens.length === 0) {
    return (
      <FilaVazia
        titulo="Nenhum atendimento disponível para sua função"
        descricao="Novas conversas compatíveis com o seu perfil aparecerão aqui automaticamente."
      />
    );
  }

  const ehRevisor = usuario.perfil === 'revisor';
  const ehAtendente = usuario.perfil === 'atendente';
  const sugestaoIA = detalhe?.ultima_classificacao?.resposta ?? null;
  const setorSugeridoValido = setores.some((s) => s.codigo === sugestaoIA?.setor);
  const assumidoPorOutro =
    detalhe?.responsavel_id && detalhe.responsavel_id !== usuario.id;
  const setorAtual = detalhe?.setor_id ? setorPorId.get(detalhe.setor_id) : null;

  return (
    <div
      id="atendimentos-container"
      className="grid min-h-0 flex-1 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_12px_36px_-16px_rgba(20,48,91,0.14)] lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)]"
    >
      {/* Coluna esquerda: Conversas */}
      <section
        id="atendimentos-lista-section"
        aria-label="Lista de conversas"
        className="flex min-h-0 flex-col border-b border-slate-200/80 lg:col-span-4 lg:border-r lg:border-b-0"
      >
        <div className="shrink-0 space-y-3 border-b border-slate-100 px-4 pt-4 pb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">Conversas</h2>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2557A7]">
                {filtrados.length} ativas
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {filtrosPerfil.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroId(f.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${filtroId === f.id
                  ? 'bg-[#FDF5E6] text-slate-900'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                  }`}
              >
                {f.rotulo}
              </button>
            ))}
          </div>

          <input
            id="atendimentos-busca"
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Filtrar conversas..."
            className="block w-full rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#164194] focus:bg-white focus:outline-none"
          />
        </div>

        <ul id="atendimentos-lista" className="min-h-0 max-h-80 flex-1 divide-y divide-slate-100 overflow-y-auto lg:max-h-none">
          {filtrados.length === 0 ? (
            <li className="p-6 text-center text-xs text-slate-500">
              Nenhuma conversa encontrada para os filtros aplicados.
            </li>
          ) : (
            filtrados.map((item) => {
              const ativo = item.id === selecionadoId;
              const setorItem = item.setor_id ? setorPorId.get(item.setor_id) : null;
              return (
                <li key={item.id}>
                  <button
                    id={`atendimento-item-${item.protocolo}`}
                    type="button"
                    onClick={() => setSelecionadoId(item.id)}
                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#164194] ${ativo ? 'bg-[#FEF9EE]' : 'hover:bg-slate-50/70'
                      }`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B2B61] text-xs font-bold text-[#F5B027]">
                      {obterIniciais(item.nome)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[13px] font-bold text-slate-900">
                          {item.nome || item.protocolo}
                        </p>
                        <span className="shrink-0 text-[10px] text-slate-400">
                          {formatarHora(item.criado_em)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {item.assunto || 'Sem assunto classificado'}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="truncate text-[10px] font-medium text-slate-400">
                          {setorItem?.departamento_nome || item.protocolo}
                        </span>
                        <PrioridadeBadge prioridade={item.prioridade} />
                      </div>
                    </div>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </section>

      {/* Coluna direita: Conversa selecionada */}
      <section
        id="atendimentos-detalhe-section"
        aria-label="Detalhes do atendimento"
        className="flex min-h-0 flex-col lg:col-span-8"
      >
        {carregandoDetalhe || !detalhe ? (
          <div className="flex flex-1 items-center justify-center p-8">
            <Carregando mensagem="Carregando conversa..." />
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Cabeçalho */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FEF4DC] text-xs font-bold text-[#14305B]">
                  {obterIniciais(detalhe.nome)}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      {detalhe.nome || 'Cliente'}
                    </h3>
                    <StatusPill status={detalhe.status} />
                    <PrioridadeBadge prioridade={detalhe.prioridade} />
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Setor: {setorAtual?.departamento_nome || 'Em triagem'} · Protocolo{' '}
                    <span className="font-mono">{detalhe.protocolo}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="hidden items-center gap-2 rounded-full border border-slate-200/80 bg-white py-1 pr-3 pl-1.5 sm:flex">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0B2B61] text-[10px] font-bold text-[#F5B027]">
                    {obterIniciais(usuario.nome)}
                  </span>
                  <span className="text-xs font-semibold text-slate-700">
                    {usuario.nome}
                  </span>
                </div>

                {ehRevisor && !assumidoPorOutro && !detalhe.responsavel_id && (
                  <button
                    id="revisao-btn-assumir"
                    type="button"
                    disabled={processando}
                    onClick={() =>
                      executarAcao(() => assumirAtendimento(detalhe.id, detalhe.versao), true)
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Assumir revisão
                  </button>
                )}

                {ehRevisor &&
                  !assumidoPorOutro &&
                  detalhe.status === 'EM_REVISAO' &&
                  setorSugeridoValido && (
                    <button
                      id="revisao-btn-confirmar-ia"
                      type="button"
                      disabled={processando}
                      onClick={handleConfirmarIA}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#164194] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0F3173] disabled:opacity-50"
                    >
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <circle cx="12" cy="12" r="9" />
                        <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Confirmar IA
                    </button>
                  )}

                {ehAtendente && detalhe.status === 'ENCAMINHADO' && (
                  <button
                    id="departamento-btn-assumir"
                    type="button"
                    disabled={processando}
                    onClick={() =>
                      executarAcao(() => assumirAtendimento(detalhe.id, detalhe.versao), true)
                    }
                    className="rounded-xl bg-[#164194] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#0F3173] disabled:opacity-50"
                  >
                    Assumir atendimento
                  </button>
                )}

                {ehAtendente && detalhe.status === 'EM_ATENDIMENTO' && (
                  <button
                    id="departamento-btn-resolver"
                    type="button"
                    disabled={processando}
                    onClick={() =>
                      executarAcao(() => resolverAtendimento(detalhe.id, detalhe.versao), true)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#164194] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#0F3173] disabled:opacity-50"
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <circle cx="12" cy="12" r="9" />
                      <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Finalizar
                  </button>
                )}
              </div>
            </div>

            {/* Faixa de classificação automática */}
            <div
              id="atendimento-triagem-banner"
              className="shrink-0 border-b border-[#F9E1EA] bg-[#FDF2F6] px-6 py-2.5 text-xs text-slate-700"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <svg width="12" height="12" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M18 8L16.75 5.25L14 4L16.75 2.75L18 0L19.25 2.75L22 4L19.25 5.25L18 8ZM18 22L16.75 19.25L14 18L16.75 16.75L18 14L19.25 16.75L22 18L19.25 19.25L18 22ZM8 19L5.5 13.5L0 11L5.5 8.5L8 3L10.5 8.5L16 11L10.5 13.5L8 19ZM8 14.15L9 12L11.15 11L9 10L8 7.85L7 10L4.85 11L7 12L8 14.15ZM8 11V11V11V11V11V11V11V11V11Z" fill="#7D2B4E">
                  </path>
                </svg>
                {sugestaoIA ? (
                  <p>
                    <span className="font-semibold text-[#881337]">Classificação automática:</span>{' '}
                    {sugestaoIA.setor} · {sugestaoIA.categoria} · Reclamação:{' '}
                    {sugestaoIA.reclamacao ? 'Sim' : 'Não'} · Risco:{' '}
                    {sugestaoIA.risco ? 'Sim' : 'Não'}
                  </p>
                ) : (
                  <p className="text-[#881337]">
                    Classificação da IA indisponível.
                    {detalhe.ultima_classificacao?.erro && ` Erro: ${detalhe.ultima_classificacao.erro}`}
                  </p>
                )}
              </div>
              <p className="mt-0.5 pl-5 text-[11px] text-slate-500">
                Espera: {formatarTempoEspera(detalhe.criado_em)} · Versão {detalhe.versao}
              </p>
            </div>

            {acaoErro && (
              <div className="px-6 pt-4">
                <AlertaErro mensagem={acaoErro} />
              </div>
            )}

            {/* Thread da conversa */}
            <div className="min-h-0 max-h-[420px] flex-1 space-y-4 overflow-y-auto bg-[#FCFDFE] p-6 lg:max-h-none">
              <div className="flex justify-center">
                <span className="rounded-full border border-slate-200/80 bg-white px-3 py-0.5 text-[11px] font-medium text-slate-500 shadow-2xs">
                  {new Date(detalhe.criado_em).toLocaleDateString('pt-BR')}
                </span>
              </div>

              <div id="atendimento-mensagem-cliente" className="flex max-w-xl items-end gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B2B61] text-[10px] font-bold text-[#F5B027]">
                  {obterIniciais(detalhe.nome)}
                </span>
                <div className="rounded-2xl rounded-bl-xs border border-slate-200/70 bg-white px-4 py-3 shadow-2xs">
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-slate-800">
                    {detalhe.mensagem}
                  </p>
                  <p className="mt-1.5 text-[10px] text-slate-400">
                    {formatarHora(detalhe.criado_em)}
                  </p>
                </div>
              </div>

              <div className="ml-auto flex max-w-xl items-end justify-end gap-2.5">
                <div className="rounded-2xl rounded-br-xs bg-[#FDF2F6] px-4 py-3 shadow-2xs">
                  <p className="text-[11px] font-semibold text-[#881337]">
                    Classify.IA · Triagem automática
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-slate-700">
                    {(() => {
                      const destinoTriagem =
                        setorAtual?.departamento_nome ||
                        (detalhe.status === 'EM_REVISAO'
                          ? 'revisão'
                          : sugestaoIA?.setor) ||
                        'revisão';
                      const foiRedirecionado =
                        Boolean(sugestaoIA) ||
                        detalhe.status === 'EM_REVISAO' ||
                        detalhe.status === 'ENCAMINHADO' ||
                        detalhe.status === 'EM_ATENDIMENTO' ||
                        detalhe.status === 'RESOLVIDO';
                      return foiRedirecionado
                        ? `Atendimento redirecionado para ${destinoTriagem}.`
                        : 'A triagem automática ainda está analisando este atendimento.';
                    })()}
                  </p>
                  <p className="mt-1.5 text-right text-[10px] text-slate-400">
                    {formatarHora(detalhe.atualizado_em || detalhe.criado_em)}
                  </p>
                </div>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F9E1EA] text-[10px] font-bold text-[#881337]">
                  IA
                </span>
              </div>

              {(detalhe.status === 'EM_ATENDIMENTO' || detalhe.status === 'RESOLVIDO') && (
                <div className="ml-auto flex max-w-xl items-end justify-end gap-2.5">
                  <div className="rounded-2xl rounded-br-xs bg-[#EEF2FF] px-4 py-3 shadow-2xs">
                    <p className="text-[11px] font-semibold text-[#1E3A8A]">
                      Atendimento · {setorAtual?.departamento_nome || 'Equipe'}
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-slate-700">
                      {detalhe.status === 'RESOLVIDO'
                        ? 'Atendimento marcado como resolvido.'
                        : 'Atendimento em andamento pela equipe responsável.'}
                    </p>
                    <p className="mt-1.5 text-right text-[10px] text-slate-400">
                      {formatarHora(detalhe.atualizado_em || detalhe.criado_em)}
                    </p>
                  </div>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B2B61] text-[10px] font-bold text-[#F5B027]">
                    {obterIniciais(usuario.nome)}
                  </span>
                </div>
              )}

              {(detalhe.eventos || [])
                .filter((ev) => ev.tipo === 'MENSAGEM_ENVIADA')
                .map((ev) => {
                  const ehCliente = ev.autor_tipo === 'cliente';
                  const autorNome = ehCliente
                    ? ev.dados?.autor_nome || detalhe.nome || 'Cliente'
                    : ev.dados?.autor_nome || usuario.nome;
                  if (ehCliente) {
                    return (
                      <div key={ev.id} className="flex max-w-xl items-end gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B2B61] text-[10px] font-bold text-[#F5B027]">
                          {obterIniciais(autorNome)}
                        </span>
                        <div className="rounded-2xl rounded-bl-xs border border-slate-200/70 bg-white px-4 py-3 shadow-2xs">
                          <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-slate-800">
                            {ev.dados?.mensagem}
                          </p>
                          <p className="mt-1.5 text-[10px] text-slate-400">
                            {formatarHora(ev.criado_em)}
                          </p>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div key={ev.id} className="ml-auto flex max-w-xl items-end justify-end gap-2.5">
                      <div className="rounded-2xl rounded-br-xs bg-[#EEF2FF] px-4 py-3 shadow-2xs">
                        <p className="text-[11px] font-semibold text-[#1E3A8A]">
                          {autorNome}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-slate-800">
                          {ev.dados?.mensagem}
                        </p>
                        <p className="mt-1.5 text-right text-[10px] text-slate-400">
                          {formatarHora(ev.criado_em)}
                        </p>
                      </div>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B2B61] text-[10px] font-bold text-[#F5B027]">
                        {obterIniciais(autorNome)}
                      </span>
                    </div>
                  );
                })}
            </div>

            {/* Painel retrátil de ações + Barra de resposta */}
            <div className="shrink-0 border-t border-slate-200/70 bg-white px-5 py-3.5">
              {ehRevisor && assumidoPorOutro && (
                <p className="mb-3 rounded-xl bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900">
                  Este atendimento já está sendo analisado por outro revisor.
                </p>
              )}

              {ehRevisor &&
                !assumidoPorOutro &&
                detalhe.status === 'EM_REVISAO' &&
                (painelAcao === 'revisao' || painelAcao === 'descartar') && (
                  <form
                    id="revisao-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (painelAcao === 'descartar') {
                        executarAcao(() =>
                          revisarAtendimento(detalhe.id, {
                            acao: 'descartar',
                            versao: detalhe.versao,
                            justificativa: justificativa.trim(),
                          })
                        );
                        return;
                      }
                      executarAcao(() =>
                        revisarAtendimento(detalhe.id, {
                          acao: 'encaminhar',
                          versao: detalhe.versao,
                          setor_id: setorId,
                          categoria,
                          reclamacao,
                          justificativa: justificativa.trim() || undefined,
                        })
                      );
                    }}
                    className="mb-3 space-y-2.5 rounded-2xl border border-slate-200/80 bg-[#FAFBFD] p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#14305B]">
                        {painelAcao === 'descartar'
                          ? 'Descartar atendimento'
                          : 'Corrigir e encaminhar'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPainelAcao(null)}
                        className="text-xs font-medium text-slate-500 hover:text-slate-800"
                      >
                        Cancelar
                      </button>
                    </div>

                    {painelAcao === 'revisao' && (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <select
                          id="rev-setor"
                          value={setorId}
                          onChange={(e) => setSetorId(e.target.value)}
                          aria-label="Setor de destino"
                          className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-[#164194] focus:outline-none"
                        >
                          {setores.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.codigo} ({s.departamento_nome})
                            </option>
                          ))}
                        </select>

                        <select
                          id="rev-cat"
                          value={categoria}
                          onChange={(e) => setCategoria(e.target.value)}
                          aria-label="Categoria"
                          className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-[#164194] focus:outline-none"
                        >
                          {CATEGORIAS.map((c) => (
                            <option key={c.valor} value={c.valor}>
                              {c.rotulo}
                            </option>
                          ))}
                        </select>

                        <label className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800">
                          <input
                            id="rev-reclamacao"
                            type="checkbox"
                            checked={reclamacao}
                            onChange={(e) => setReclamacao(e.target.checked)}
                            className="h-3.5 w-3.5 rounded border-slate-300 text-[#164194]"
                          />
                          Reclamação
                        </label>
                      </div>
                    )}

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        id="rev-just"
                        type="text"
                        value={justificativa}
                        onChange={(e) => setJustificativa(e.target.value)}
                        placeholder={
                          painelAcao === 'descartar'
                            ? 'Justificativa obrigatória para descarte (10 a 500 caracteres)...'
                            : 'Justificativa (obrigatória ao corrigir, 10 a 500 caracteres)...'
                        }
                        className="block w-full flex-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#164194] focus:outline-none"
                      />
                      {painelAcao === 'descartar' ? (
                        <button
                          id="revisao-btn-descartar"
                          type="submit"
                          disabled={processando || justificativa.trim().length < 10}
                          className="shrink-0 rounded-full bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
                        >
                          Confirmar descarte
                        </button>
                      ) : (
                        <button
                          id="revisao-btn-encaminhar"
                          type="submit"
                          disabled={processando}
                          className="shrink-0 rounded-full bg-[#083B8A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#062E6E] disabled:opacity-50"
                        >
                          Encaminhar
                        </button>
                      )}
                    </div>
                  </form>
                )}

              {ehAtendente &&
                painelAcao === 'devolver' &&
                (detalhe.status === 'ENCAMINHADO' || detalhe.status === 'EM_ATENDIMENTO') && (
                  <form
                    id="departamento-devolver-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      executarAcao(() =>
                        devolverAtendimento(detalhe.id, {
                          motivo: motivoDevolucao.trim(),
                          versao: detalhe.versao,
                        })
                      );
                    }}
                    className="mb-3 space-y-2.5 rounded-2xl border border-amber-200 bg-[#FFF9EB] p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#9E6B0B]">
                        Devolver para revisão
                      </span>
                      <button
                        type="button"
                        onClick={() => setPainelAcao(null)}
                        className="text-xs font-medium text-slate-500 hover:text-slate-800"
                      >
                        Cancelar
                      </button>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        id="dept-devolver"
                        type="text"
                        value={motivoDevolucao}
                        onChange={(e) => setMotivoDevolucao(e.target.value)}
                        placeholder="Motivo para devolver à revisão (10 a 500 caracteres)..."
                        className="block w-full flex-1 rounded-full border border-amber-200 bg-white px-4 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#164194] focus:outline-none"
                      />
                      <button
                        id="departamento-btn-devolver"
                        type="submit"
                        disabled={processando || motivoDevolucao.trim().length < 10}
                        className="shrink-0 rounded-full bg-[#083B8A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#062E6E] disabled:opacity-50"
                      >
                        Confirmar devolução
                      </button>
                    </div>
                  </form>
                )}

              <form
                id="atendimento-composer-form"
                onSubmit={handleEnviarResposta}
                className="relative flex items-center gap-2.5"
              >
                <div className="relative shrink-0">
                  <button
                    id="atendimento-btn-opcoes"
                    type="button"
                    aria-label="Mais opções do atendimento"
                    aria-expanded={menuOpcoesAberto}
                    onClick={() => setMenuOpcoesAberto((prev) => !prev)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/80 bg-[#F4F6FA] text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#083B8A]"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="currentColor">
                      <circle cx="12" cy="5.5" r="1.75" />
                      <circle cx="12" cy="12" r="1.75" />
                      <circle cx="12" cy="18.5" r="1.75" />
                    </svg>
                  </button>

                  {menuOpcoesAberto && (
                    <div
                      id="atendimento-menu-opcoes"
                      role="menu"
                      className="absolute bottom-12 left-0 z-20 w-56 overflow-hidden rounded-2xl border border-slate-200/80 bg-white py-1.5 shadow-lg"
                    >
                      {ehRevisor && !assumidoPorOutro && !detalhe.responsavel_id && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpcoesAberto(false);
                            executarAcao(() => assumirAtendimento(detalhe.id, detalhe.versao), true);
                          }}
                          className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Assumir revisão
                        </button>
                      )}

                      {ehRevisor &&
                        !assumidoPorOutro &&
                        detalhe.status === 'EM_REVISAO' &&
                        setorSugeridoValido && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuOpcoesAberto(false);
                              handleConfirmarIA();
                            }}
                            className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                          >
                            Confirmar IA
                          </button>
                        )}

                      {ehRevisor && !assumidoPorOutro && detalhe.status === 'EM_REVISAO' && (
                        <>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuOpcoesAberto(false);
                              setPainelAcao('revisao');
                            }}
                            className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Corrigir / Encaminhar
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuOpcoesAberto(false);
                              setPainelAcao('descartar');
                            }}
                            className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-rose-700 hover:bg-rose-50"
                          >
                            Descartar atendimento
                          </button>
                        </>
                      )}

                      {ehAtendente && detalhe.status === 'ENCAMINHADO' && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpcoesAberto(false);
                            executarAcao(() => assumirAtendimento(detalhe.id, detalhe.versao), true);
                          }}
                          className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Assumir atendimento
                        </button>
                      )}

                      {ehAtendente && detalhe.status === 'EM_ATENDIMENTO' && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpcoesAberto(false);
                            executarAcao(() => resolverAtendimento(detalhe.id, detalhe.versao), true);
                          }}
                          className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                        >
                          Resolver atendimento
                        </button>
                      )}

                      {ehAtendente &&
                        (detalhe.status === 'ENCAMINHADO' ||
                          detalhe.status === 'EM_ATENDIMENTO') && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuOpcoesAberto(false);
                              setPainelAcao('devolver');
                            }}
                            className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-amber-800 hover:bg-amber-50"
                          >
                            Devolver para revisão
                          </button>
                        )}

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpcoesAberto(false);
                          carregarDetalhe(detalhe.id);
                        }}
                        className="flex w-full items-center gap-2.5 border-t border-slate-100 px-4 py-2 text-left text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Atualizar conversa
                      </button>
                    </div>
                  )}
                </div>

                <input
                  id="atendimento-resposta-input"
                  type="text"
                  value={resposta}
                  disabled={
                    enviandoResposta ||
                    detalhe.status === 'RESOLVIDO' ||
                    detalhe.status === 'DESCARTADO'
                  }
                  onChange={(e) => setResposta(e.target.value)}
                  placeholder={
                    detalhe.status === 'RESOLVIDO' || detalhe.status === 'DESCARTADO'
                      ? 'Atendimento encerrado.'
                      : `Digite sua resposta para ${detalhe.nome || 'o cliente'}...`
                  }
                  className="block h-10 w-full flex-1 rounded-full border border-slate-200/80 bg-[#F6F8FB] px-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#083B8A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#083B8A]/15 disabled:opacity-60"
                />

                <button
                  id="atendimento-btn-enviar"
                  type="submit"
                  disabled={
                    enviandoResposta ||
                    !resposta.trim() ||
                    detalhe.status === 'RESOLVIDO' ||
                    detalhe.status === 'DESCARTADO'
                  }
                  className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#083B8A] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#062E6E] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#083B8A]"
                >
                  <span>{enviandoResposta ? 'Enviando...' : 'Enviar'}</span>
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 2 11 13" />
                    <path d="M22 2 15 22l-4-9-9-4 20-7Z" />
                  </svg>
                </button>
              </form>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

