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
  devolverAtendimento,
  listarAtendimentos,
  resolverAtendimento,
} from '../../services/atendimentos.service.js';
import { formatarTempoEspera } from '../../utils/tempo.js';

export default function FilaDepartamento({ usuario }) {
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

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
    <div id="departamento-container" className="grid gap-6 lg:grid-cols-12">
      <section id="departamento-lista-section" aria-label="Fila do departamento" className="space-y-3 lg:col-span-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Fila do departamento ({itens.length})
          </h2>
          <button
            id="departamento-btn-atualizar"
            type="button"
            onClick={carregarFila}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
          >
            Atualizar
          </button>
        </div>

        <ul id="departamento-lista" className="space-y-2">
          {itens.map((item) => {
            const ativo = item.id === selecionadoId;
            return (
              <li key={item.id}>
                <button
                  id={`departamento-item-${item.protocolo}`}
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
                    {item.assunto || 'Atendimento encaminhado'}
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

      <section id="departamento-detalhe-section" aria-label="Detalhes do atendimento" className="lg:col-span-7">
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
                  {detalhe.assunto || 'Atendimento'}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Cliente: {detalhe.nome} ({detalhe.email})
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <PrioridadeBadge prioridade={detalhe.prioridade} />
                <StatusBadge status={detalhe.status} />
              </div>
            </div>

            {acaoErro && <AlertaErro mensagem={acaoErro} />}

            <div id="departamento-mensagem" className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Mensagem do cliente
              </h4>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-900">
                {detalhe.mensagem}
              </p>
            </div>

            {podeAtender && (
              <div className="space-y-4 border-t border-slate-200 pt-4">
                <div className="flex flex-wrap gap-2">
                  {detalhe.status === 'ENCAMINHADO' && (
                    <button
                      id="departamento-btn-assumir"
                      type="button"
                      disabled={processando}
                      onClick={() =>
                        executarAcao(() =>
                          assumirAtendimento(detalhe.id, detalhe.versao)
                        )
                      }
                      className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      Assumir atendimento
                    </button>
                  )}

                  {detalhe.status === 'EM_ATENDIMENTO' && (
                    <button
                      id="departamento-btn-resolver"
                      type="button"
                      disabled={processando}
                      onClick={() =>
                        executarAcao(() =>
                          resolverAtendimento(detalhe.id, detalhe.versao)
                        )
                      }
                      className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      Marcar como resolvido
                    </button>
                  )}
                </div>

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
                  className="space-y-2 rounded-lg border border-slate-200 p-4"
                >
                  <label
                    htmlFor="dept-devolver"
                    className="block text-xs font-semibold text-slate-800"
                  >
                    Devolver para revisão (motivo obrigatório, 10 a 500 caracteres)
                  </label>
                  <textarea
                    id="dept-devolver"
                    rows={2}
                    value={motivoDevolucao}
                    onChange={(e) => setMotivoDevolucao(e.target.value)}
                    placeholder="Explique por que este atendimento precisa voltar para revisão..."
                    className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                  <button
                    id="departamento-btn-devolver"
                    type="submit"
                    disabled={processando || motivoDevolucao.trim().length < 10}
                    className="rounded-lg border border-amber-400 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-50"
                  >
                    Devolver para revisão
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

