import { useEffect, useState } from 'react';
import {
  AlertaErro,
  Carregando,
  FilaVazia,
} from '../../components/EstadoLista.jsx';
import PrioridadeBadge from '../../components/PrioridadeBadge.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import {
  assumirAtendimento,
  detalharAtendimento,
  listarAtendimentos,
  listarSetoresAtivos,
  revisarAtendimento,
} from '../../services/atendimentos.service.js';
import { formatarTempoEspera } from '../../utils/tempo.js';

const CATEGORIAS = [
  { valor: 'problema', rotulo: 'Problema' },
  { valor: 'solicitacao', rotulo: 'Solicitação' },
  { valor: 'informacao', rotulo: 'Informação' },
  { valor: 'sugestao', rotulo: 'Sugestão' },
];

export default function FilaRevisao({ usuario }) {
  const [itens, setItens] = useState([]);
  const [setores, setSetores] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const [selecionadoId, setSelecionadoId] = useState(null);
  const [detalhe, setDetalhe] = useState(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);

  const [setorId, setSetorId] = useState('');
  const [categoria, setCategoria] = useState('solicitacao');
  const [reclamacao, setReclamacao] = useState(false);
  const [justificativa, setJustificativa] = useState('');
  const [acaoErro, setAcaoErro] = useState('');
  const [processando, setProcessando] = useState(false);

  async function carregarFila() {
    setCarregando(true);
    setErro('');
    try {
      const [listaRes, setoresRes] = await Promise.all([
        listarAtendimentos({ limite: 100 }),
        listarSetoresAtivos(),
      ]);

      const fila = (listaRes.itens || []).filter(
        (i) => i.status === 'EM_REVISAO' || i.status === 'AGUARDANDO_IA'
      );
      setItens(fila);
      setSetores(setoresRes.itens || []);

      if (fila.length > 0) {
        const aindaExiste = fila.some((i) => i.id === selecionadoId);
        const proximoId = aindaExiste ? selecionadoId : fila[0].id;
        setSelecionadoId(proximoId);
      } else {
        setSelecionadoId(null);
        setDetalhe(null);
      }
    } catch (err) {
      setErro(err.mensagem || 'Erro ao carregar a fila de revisão.');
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
    } catch (err) {
      setAcaoErro(err.mensagem || 'Erro ao carregar os detalhes do atendimento.');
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

  async function handleAssumir() {
    if (!detalhe) return;
    setProcessando(true);
    setAcaoErro('');
    try {
      await assumirAtendimento(detalhe.id, detalhe.versao);
      await carregarFila();
      await carregarDetalhe(detalhe.id);
    } catch (err) {
      setAcaoErro(err.mensagem || 'Não foi possível assumir este atendimento.');
      await carregarFila();
    } finally {
      setProcessando(false);
    }
  }

  async function handleConfirmarIA() {
    if (!detalhe) return;
    const sugestao = detalhe.ultima_classificacao?.resposta;
    const setorSugerido = setores.find((s) => s.codigo === sugestao?.setor);
    if (!sugestao || !setorSugerido) {
      setAcaoErro('A sugestão da IA não aponta para um setor ativo; escolha o setor abaixo e informe uma justificativa.');
      return;
    }

    setProcessando(true);
    setAcaoErro('');
    try {
      await revisarAtendimento(detalhe.id, {
        acao: 'encaminhar',
        versao: detalhe.versao,
        setor_id: setorSugerido.id,
        categoria: sugestao.categoria,
        reclamacao: Boolean(sugestao.reclamacao),
      });
      await carregarFila();
    } catch (err) {
      setAcaoErro(err.mensagem || 'Erro ao confirmar sugestão da IA.');
      await carregarFila();
    } finally {
      setProcessando(false);
    }
  }

  async function handleCorrigirEEncaminhar(e) {
    e.preventDefault();
    if (!detalhe) return;
    setProcessando(true);
    setAcaoErro('');
    try {
      await revisarAtendimento(detalhe.id, {
        acao: 'encaminhar',
        versao: detalhe.versao,
        setor_id: setorId,
        categoria,
        reclamacao,
        justificativa: justificativa.trim() || undefined,
      });
      await carregarFila();
    } catch (err) {
      setAcaoErro(err.mensagem || 'Erro ao encaminhar atendimento.');
      if (err.status === 409) await carregarFila();
    } finally {
      setProcessando(false);
    }
  }

  async function handleDescartar() {
    if (!detalhe) return;
    setProcessando(true);
    setAcaoErro('');
    try {
      await revisarAtendimento(detalhe.id, {
        acao: 'descartar',
        versao: detalhe.versao,
        justificativa: justificativa.trim(),
      });
      await carregarFila();
    } catch (err) {
      setAcaoErro(err.mensagem || 'Erro ao descartar atendimento.');
      if (err.status === 409) await carregarFila();
    } finally {
      setProcessando(false);
    }
  }

  if (carregando) {
    return <Carregando mensagem="Carregando fila de revisão..." />;
  }

  if (erro) {
    return <AlertaErro mensagem={erro} onTentarNovamente={carregarFila} />;
  }

  if (itens.length === 0) {
    return (
      <FilaVazia
        titulo="Nenhum atendimento na fila de revisão"
        descricao="Todos os atendimentos pendentes já foram revisados."
      />
    );
  }

  const podeRevisar = usuario.perfil === 'revisor';
  const sugestaoIA = detalhe?.ultima_classificacao?.resposta ?? null;
  const setorSugeridoValido = setores.some((s) => s.codigo === sugestaoIA?.setor);
  const assumidoPorOutro =
    detalhe?.responsavel_id && detalhe.responsavel_id !== usuario.id;

  return (
    <div id="revisao-container" className="grid gap-6 lg:grid-cols-12">
      <section id="revisao-lista-section" aria-label="Lista de revisão" className="space-y-3 lg:col-span-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Fila de revisão ({itens.length})
          </h2>
          <button
            id="revisao-btn-atualizar"
            type="button"
            onClick={carregarFila}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
          >
            Atualizar
          </button>
        </div>

        <ul id="revisao-lista" className="space-y-2">
          {itens.map((item) => {
            const ativo = item.id === selecionadoId;
            return (
              <li key={item.id}>
                <button
                  id={`revisao-item-${item.protocolo}`}
                  type="button"
                  onClick={() => setSelecionadoId(item.id)}
                  className={`w-full rounded-lg border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                    ativo
                      ? 'border-slate-900 bg-slate-900/5'
                      : 'border-slate-200 bg-white hover:border-slate-400'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-700">
                      {item.protocolo}
                    </span>
                    <span className="text-xs font-medium text-slate-600">
                      Espera: {formatarTempoEspera(item.criado_em)}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                    {item.assunto || 'Sem assunto classificado'}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <PrioridadeBadge prioridade={item.prioridade} />
                    <StatusBadge status={item.status} />
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section id="revisao-detalhe-section" aria-label="Detalhes da revisão" className="lg:col-span-7">
        {carregandoDetalhe || !detalhe ? (
          <Carregando mensagem="Carregando detalhes..." />
        ) : (
          <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <p className="font-mono text-xs font-semibold text-slate-600">
                  {detalhe.protocolo} · versão {detalhe.versao}
                </p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">
                  {detalhe.assunto || 'Atendimento para revisão'}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <PrioridadeBadge prioridade={detalhe.prioridade} />
                <StatusBadge status={detalhe.status} />
              </div>
            </div>

            {acaoErro && <AlertaErro mensagem={acaoErro} />}

            <div className="grid gap-4 md:grid-cols-2">
              <div id="revisao-mensagem-original" className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  Mensagem original
                </h4>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-900">
                  {detalhe.mensagem}
                </p>
              </div>

              <div id="revisao-sugestao-ia" className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wide text-indigo-950">
                  Sugestão da IA
                </h4>
                {sugestaoIA ? (
                  <dl className="mt-2 space-y-1 text-sm text-slate-900">
                    <div>
                      <dt className="inline font-semibold">Setor:</dt>{' '}
                      <dd className="inline">{sugestaoIA.setor}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold">Categoria:</dt>{' '}
                      <dd className="inline">{sugestaoIA.categoria}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold">Reclamação:</dt>{' '}
                      <dd className="inline">{sugestaoIA.reclamacao ? 'Sim' : 'Não'}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold">Sinal de risco:</dt>{' '}
                      <dd className="inline">{sugestaoIA.risco ? 'Sim' : 'Não'}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold">Assunto:</dt>{' '}
                      <dd className="inline">{sugestaoIA.assunto}</dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-2 text-sm text-slate-700">
                    Nenhuma classificação válida da IA disponível.
                    {detalhe.ultima_classificacao?.erro && (
                      <span className="mt-1 block text-xs text-red-800">
                        Erro: {detalhe.ultima_classificacao.erro}
                      </span>
                    )}
                  </p>
                )}
              </div>
            </div>

            {podeRevisar && (
              <div className="space-y-4 border-t border-slate-200 pt-4">
                {assumidoPorOutro ? (
                  <p className="rounded-md bg-amber-50 p-3 text-sm font-medium text-amber-900">
                    Este atendimento já está sendo analisado por outro revisor.
                  </p>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {!detalhe.responsavel_id && (
                        <button
                          id="revisao-btn-assumir"
                          type="button"
                          disabled={processando}
                          onClick={handleAssumir}
                          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100 disabled:opacity-50"
                        >
                          Assumir revisão
                        </button>
                      )}

                      {detalhe.status === 'EM_REVISAO' && setorSugeridoValido && (
                        <button
                          id="revisao-btn-confirmar-ia"
                          type="button"
                          disabled={processando}
                          onClick={handleConfirmarIA}
                          className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          Confirmar sugestão da IA
                        </button>
                      )}
                    </div>

                    {detalhe.status === 'EM_REVISAO' && (
                      <form id="revisao-form" onSubmit={handleCorrigirEEncaminhar} className="space-y-3 rounded-lg border border-slate-200 p-4">
                        <h4 className="text-sm font-bold text-slate-900">
                          Corrigir, encaminhar ou descartar
                        </h4>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label htmlFor="rev-setor" className="block text-xs font-semibold text-slate-800">
                              Setor de destino
                            </label>
                            <select
                              id="rev-setor"
                              value={setorId}
                              onChange={(e) => setSetorId(e.target.value)}
                              className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                            >
                              {setores.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.codigo} ({s.departamento_nome})
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label htmlFor="rev-cat" className="block text-xs font-semibold text-slate-800">
                              Categoria
                            </label>
                            <select
                              id="rev-cat"
                              value={categoria}
                              onChange={(e) => setCategoria(e.target.value)}
                              className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                            >
                              {CATEGORIAS.map((c) => (
                                <option key={c.valor} value={c.valor}>
                                  {c.rotulo}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <label className="flex items-center gap-2 text-sm font-medium text-slate-900">
                          <input
                            id="rev-reclamacao"
                            type="checkbox"
                            checked={reclamacao}
                            onChange={(e) => setReclamacao(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                          Marcar como reclamação
                        </label>

                        <div>
                          <label htmlFor="rev-just" className="block text-xs font-semibold text-slate-800">
                            Justificativa (obrigatória ao corrigir ou descartar, 10 a 500 caracteres)
                          </label>
                          <textarea
                            id="rev-just"
                            rows={2}
                            value={justificativa}
                            onChange={(e) => setJustificativa(e.target.value)}
                            placeholder="Explique o motivo da correção ou descarte..."
                            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
                          />
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            id="revisao-btn-encaminhar"
                            type="submit"
                            disabled={processando}
                            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                          >
                            Encaminhar
                          </button>
                          <button
                            id="revisao-btn-descartar"
                            type="button"
                            disabled={processando}
                            onClick={handleDescartar}
                            className="rounded-lg border border-red-400 bg-red-50 px-4 py-2 text-sm font-semibold text-red-900 hover:bg-red-100 disabled:opacity-50"
                          >
                            Descartar
                          </button>
                        </div>
                      </form>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

