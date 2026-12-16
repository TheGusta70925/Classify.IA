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
  resolverAtendimento,
} from '../../services/atendimentos.service.js';
import { formatarTempoEspera } from '../../utils/tempo.js';

const FILTROS_STATUS = [
  { valor: 'TODAS', rotulo: 'Todas' },
  { valor: 'ENCAMINHADO', rotulo: 'Encaminhados' },
  { valor: 'EM_ATENDIMENTO', rotulo: 'Em andamento' },
];

const ESTILOS_STATUS_PILL = {
  ENCAMINHADO: { rotulo: 'Encaminhado', pill: 'bg-blue-50 text-blue-700', dot: '#2563EB' },
  EM_ATENDIMENTO: { rotulo: 'Em andamento', pill: 'bg-amber-50 text-amber-800', dot: '#D97706' },
  RESOLVIDO: { rotulo: 'Resolvido', pill: 'bg-emerald-50 text-emerald-700', dot: '#16A34A' },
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

export default function FilaDepartamento({ usuario, buscaGlobal = '' }) {
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroStatus, setFiltroStatus] = useState('TODAS');
  const [busca, setBusca] = useState('');

  const [selecionadoId, setSelecionadoId] = useState(null);
  const [detalhe, setDetalhe] = useState(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);

  const [motivoDevolucao, setMotivoDevolucao] = useState('');
  const [acaoErro, setAcaoErro] = useState('');
  const [processando, setProcessando] = useState(false);

  async function carregarFila() {
    setCarregando(true);
    setErro('');
    try {
      const res = await listarAtendimentos({ limite: 100 });
      const fila = (res.itens || []).filter(
        (i) => i.status === 'ENCAMINHADO' || i.status === 'EM_ATENDIMENTO'
      );
      setItens(fila);

      if (fila.length > 0) {
        const aindaExiste = fila.some((i) => i.id === selecionadoId);
        setSelecionadoId(aindaExiste ? selecionadoId : fila[0].id);
      } else {
        setSelecionadoId(null);
        setDetalhe(null);
      }
    } catch (err) {
      setErro(err.mensagem || 'Erro ao carregar a fila do departamento.');
    } finally {
      setCarregando(false);
    }
  }

  async function carregarDetalhe(id) {
    if (!id) return;
    setCarregandoDetalhe(true);
    setAcaoErro('');
    try {
      const data = await detalharAtendimento(id);
      setDetalhe(data);
      setMotivoDevolucao('');
    } catch (err) {
      setAcaoErro(err.mensagem || 'Erro ao carregar detalhes do atendimento.');
    } finally {
      setCarregandoDetalhe(false);
    }
  }

  useEffect(() => {
    carregarFila();
  }, []);

  useEffect(() => {
    if (selecionadoId) {
      carregarDetalhe(selecionadoId);
    }
  }, [selecionadoId]);

  async function executarAcao(fn) {
    setProcessando(true);
    setAcaoErro('');
    try {
      await fn();
      await carregarFila();
      if (detalhe?.id) {
        await carregarDetalhe(detalhe.id);
      }
    } catch (err) {
      setAcaoErro(err.mensagem || 'Não foi possível concluir a ação.');
      if (err.status === 409) await carregarFila();
    } finally {
      setProcessando(false);
    }
  }

  const filtrados = useMemo(() => {
    const termo = (busca || buscaGlobal).trim().toLowerCase();
    return itens.filter((item) => {
      if (filtroStatus !== 'TODAS' && item.status !== filtroStatus) return false;
      if (!termo) return true;
      return (
        (item.nome || '').toLowerCase().includes(termo) ||
        (item.protocolo || '').toLowerCase().includes(termo) ||
        (item.assunto || '').toLowerCase().includes(termo)
      );
    });
  }, [itens, filtroStatus, busca, buscaGlobal]);

  if (carregando) {
    return <Carregando mensagem="Carregando fila do departamento..." />;
  }

  if (erro) {
    return <AlertaErro mensagem={erro} onTentarNovamente={carregarFila} />;
  }

  if (itens.length === 0) {
    return (
      <FilaVazia
        titulo="Nenhum atendimento na fila do departamento"
        descricao="Novos atendimentos encaminhados aparecerão aqui automaticamente."
      />
    );
  }

  const podeAtender = usuario.perfil === 'atendente';

  return (
    <div
      id="departamento-container"
      className="grid min-h-[640px] overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_12px_36px_-16px_rgba(20,48,91,0.14)] lg:grid-cols-12"
    >
      {/* Coluna esquerda: Conversas */}
      <section
        id="departamento-lista-section"
        aria-label="Fila do departamento"
        className="flex flex-col border-b border-slate-200/80 lg:col-span-4 lg:border-r lg:border-b-0"
      >
        <div className="space-y-3 border-b border-slate-100 px-4 pt-4 pb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">Conversas</h2>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2557A7]">
                {filtrados.length} ativas
              </span>
            </div>
            <button
              id="departamento-btn-atualizar"
              type="button"
              onClick={carregarFila}
              className="rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              Atualizar
            </button>
          </div>

          <div className="flex flex-wrap gap-1">
            {FILTROS_STATUS.map((f) => (
              <button
                key={f.valor}
                type="button"
                onClick={() => setFiltroStatus(f.valor)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  filtroStatus === f.valor
                    ? 'bg-[#FDF5E6] text-slate-900'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                }`}
              >
                {f.rotulo}
              </button>
            ))}
          </div>

          <input
            id="departamento-busca"
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Filtrar conversas..."
            className="block w-full rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#164194] focus:bg-white focus:outline-none"
          />
        </div>

        <ul id="departamento-lista" className="flex-1 divide-y divide-slate-100 overflow-y-auto">
          {filtrados.length === 0 ? (
            <li className="p-6 text-center text-xs text-slate-500">
              Nenhuma conversa encontrada para os filtros aplicados.
            </li>
          ) : (
            filtrados.map((item) => {
              const ativo = item.id === selecionadoId;
              return (
                <li key={item.id}>
                  <button
                    id={`departamento-item-${item.protocolo}`}
                    type="button"
                    onClick={() => setSelecionadoId(item.id)}
                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#164194] ${
                      ativo ? 'bg-[#FEF9EE]' : 'hover:bg-slate-50/70'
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
                        {item.assunto || 'Atendimento encaminhado'}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-slate-400">
                          {item.protocolo}
                        </span>
                        <StatusPill status={item.status} />
                      </div>
                    </div>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </section>

      {/* Coluna direita: Detalhes e Ações */}
      <section
        id="departamento-detalhe-section"
        aria-label="Detalhes do atendimento"
        className="flex flex-col lg:col-span-8"
      >
        {carregandoDetalhe || !detalhe ? (
          <div className="flex flex-1 items-center justify-center p-8">
            <Carregando mensagem="Carregando detalhes..." />
          </div>
        ) : (
          <div className="flex flex-1 flex-col">
            {/* Cabeçalho */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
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
                    {detalhe.assunto || 'Atendimento'} · Protocolo{' '}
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

                {podeAtender && detalhe.status === 'ENCAMINHADO' && (
                  <button
                    id="departamento-btn-assumir"
                    type="button"
                    disabled={processando}
                    onClick={() =>
                      executarAcao(() =>
                        assumirAtendimento(detalhe.id, detalhe.versao)
                      )
                    }
                    className="rounded-xl bg-[#164194] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#0F3173] disabled:opacity-50"
                  >
                    Assumir atendimento
                  </button>
                )}

                {podeAtender && detalhe.status === 'EM_ATENDIMENTO' && (
                  <button
                    id="departamento-btn-resolver"
                    type="button"
                    disabled={processando}
                    onClick={() =>
                      executarAcao(() =>
                        resolverAtendimento(detalhe.id, detalhe.versao)
                      )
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

            {/* Faixa blush de triagem */}
            <div className="border-b border-[#F9E1EA] bg-[#FDF2F6] px-6 py-2.5 text-xs text-slate-700">
              <div className="flex flex-wrap items-center gap-1.5">
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#9D174D]" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 3v4M12 17v4M3 12h4M17 12h4" strokeLinecap="round" />
                  <circle cx="12" cy="12" r="2.5" />
                </svg>
                <p>
                  <span className="font-semibold text-[#881337]">Triagem automática:</span>{' '}
                  Categoria <strong>{detalhe.categoria || '—'}</strong> · Encaminhado para{' '}
                  <strong>{usuario.nome}</strong>
                </p>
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
            <div className="flex-1 space-y-4 overflow-y-auto bg-[#FCFDFE] p-6">
              <div className="flex justify-center">
                <span className="rounded-full border border-slate-200/80 bg-white px-3 py-0.5 text-[11px] font-medium text-slate-500 shadow-2xs">
                  {new Date(detalhe.criado_em).toLocaleDateString('pt-BR')}
                </span>
              </div>

              <div id="departamento-mensagem" className="flex max-w-xl items-end gap-2.5">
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

              {detalhe.status === 'EM_ATENDIMENTO' && (
                <div className="ml-auto flex max-w-xl items-end justify-end gap-2.5">
                  <div className="rounded-2xl rounded-br-xs bg-[#EEF2FF] px-4 py-3 shadow-2xs">
                    <p className="text-[11px] font-semibold text-[#1E3A8A]">
                      {usuario.nome}
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-slate-700">
                      Atendimento em andamento sob sua responsabilidade. Clique em Finalizar quando concluir ou informe o motivo abaixo para devolver à revisão.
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
            </div>

            {/* Barra inferior de devolução */}
            {podeAtender && (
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
                className="flex flex-col gap-2.5 border-t border-slate-200/70 bg-white px-6 py-4 sm:flex-row sm:items-center"
              >
                <input
                  id="dept-devolver"
                  type="text"
                  value={motivoDevolucao}
                  onChange={(e) => setMotivoDevolucao(e.target.value)}
                  placeholder="Motivo para devolver à revisão (10 a 500 caracteres)..."
                  className="block w-full flex-1 rounded-full border border-slate-200 bg-[#F6F8FB] px-4 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#164194] focus:bg-white focus:outline-none"
                />
                <button
                  id="departamento-btn-devolver"
                  type="submit"
                  disabled={processando || motivoDevolucao.trim().length < 10}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#164194] px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#0F3173] disabled:opacity-50"
                >
                  Devolver para revisão
                </button>
              </form>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
