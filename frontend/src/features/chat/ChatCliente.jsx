import { useEffect, useState } from 'react';
import { AlertaErro } from '../../components/EstadoLista.jsx';
import {
  consultarProtocolo,
  criarAtendimento,
  responderPorProtocolo,
} from '../../services/atendimentos.service.js';

const STORAGE_KEY = 'classify_codigo_acesso';

export default function ChatCliente() {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erroGeral, setErroGeral] = useState('');
  const [errosCampo, setErrosCampo] = useState({});

  const [codigoSalvo, setCodigoSalvo] = useState(
    () => localStorage.getItem(STORAGE_KEY) || ''
  );
  const [codigoExibidoUnico, setCodigoExibidoUnico] = useState('');
  const [copiado, setCopiado] = useState(false);

  const [codigoConsulta, setCodigoConsulta] = useState('');
  const [atendimentoAtivo, setAtendimentoAtivo] = useState(null);
  const [carregandoStatus, setCarregandoStatus] = useState(false);
  const [erroConsulta, setErroConsulta] = useState('');
  const [respostaCliente, setRespostaCliente] = useState('');
  const [enviandoResposta, setEnviandoResposta] = useState(false);

  async function carregarStatus(protocolo, { silencioso = false } = {}) {
    if (!protocolo) return;
    setCarregandoStatus(true);
    setErroConsulta('');
    try {
      const dados = await consultarProtocolo(protocolo.trim().toUpperCase());
      setAtendimentoAtivo(dados);
      localStorage.setItem(STORAGE_KEY, dados.protocolo);
      setCodigoSalvo(dados.protocolo);
    } catch (err) {
      if (silencioso) {
        localStorage.removeItem(STORAGE_KEY);
        setCodigoSalvo('');
      } else {
        setErroConsulta(err.mensagem || 'Não foi possível consultar este código.');
      }
      setAtendimentoAtivo(null);
    } finally {
      setCarregandoStatus(false);
    }
  }

  useEffect(() => {
    if (codigoSalvo) {
      carregarStatus(codigoSalvo, { silencioso: true });
    }
  }, []);

  useEffect(() => {
    if (!erroConsulta) return undefined;
    const timer = setTimeout(() => {
      setErroConsulta('');
    }, 5000);
    return () => clearTimeout(timer);
  }, [erroConsulta]);

  function validarFormulario() {
    const erros = {};
    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim();
    const msgLimpa = mensagem.trim();

    if (nomeLimpo.length < 2 || nomeLimpo.length > 120) {
      erros.nome = 'Informe seu nome (2 a 120 caracteres).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo) || emailLimpo.length > 254) {
      erros.email = 'Informe um e-mail válido.';
    }
    if (msgLimpa.length < 10 || msgLimpa.length > 5000) {
      erros.mensagem = 'Descreva sua solicitação (10 a 5.000 caracteres).';
    }

    setErrosCampo(erros);
    return Object.keys(erros).length === 0;
  }

  async function handleEnviar(e) {
    e.preventDefault();
    setErroGeral('');
    setErroConsulta('');
    if (!validarFormulario()) return;

    setEnviando(true);
    try {
      const criado = await criarAtendimento({ nome, email, mensagem });
      localStorage.setItem(STORAGE_KEY, criado.protocolo);
      setCodigoSalvo(criado.protocolo);
      setCodigoExibidoUnico(criado.protocolo);
      setAtendimentoAtivo({
        protocolo: criado.protocolo,
        status: criado.status,
        criado_em: criado.criado_em,
        atualizado_em: criado.criado_em,
        mensagens: [
          {
            id: 'inicial',
            autor: 'cliente',
            autor_nome: 'Você',
            texto: mensagem.trim(),
            criado_em: criado.criado_em,
          },
        ],
      });
      setMensagem('');
      setErrosCampo({});
    } catch (err) {
      setErroGeral(err.mensagem || 'Não foi possível enviar seu atendimento.');
    } finally {
      setEnviando(false);
    }
  }

  async function handleCopiar() {
    if (!codigoExibidoUnico) return;
    await navigator.clipboard.writeText(codigoExibidoUnico);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }

  function handleBaixar() {
    if (!codigoExibidoUnico) return;
    const conteudo = `Código de acesso ao chat Classify.IA: ${codigoExibidoUnico}\nGuarde este código para acompanhar seu atendimento.\n`;
    const blob = new Blob([conteudo], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `codigo-atendimento-${codigoExibidoUnico}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleNovoAtendimento() {
    localStorage.removeItem(STORAGE_KEY);
    setCodigoSalvo('');
    setCodigoExibidoUnico('');
    setAtendimentoAtivo(null);
    setErroConsulta('');
    setRespostaCliente('');
  }

  async function handleEnviarRespostaCliente(e) {
    e.preventDefault();
    const texto = respostaCliente.trim();
    if (!atendimentoAtivo || !texto || enviandoResposta) return;

    setEnviandoResposta(true);
    setErroConsulta('');
    try {
      const novaMensagem = await responderPorProtocolo(
        atendimentoAtivo.protocolo,
        texto
      );
      setAtendimentoAtivo((prev) =>
        prev
          ? {
              ...prev,
              atualizado_em: novaMensagem.criado_em,
              mensagens: [...(prev.mensagens || []), novaMensagem],
            }
          : prev
      );
      setRespostaCliente('');
    } catch (err) {
      setErroConsulta(err.mensagem || 'Não foi possível enviar sua mensagem.');
    } finally {
      setEnviandoResposta(false);
    }
  }

  const contagem = mensagem.trim().length;
  const inputComIconeClass =
    'block w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14305B] focus:outline-none focus:ring-2 focus:ring-[#14305B]/15';

  return (
    <div className="flex flex-1 flex-col items-center justify-between">
      <div className="flex w-full flex-1 items-center justify-center py-6">
        {atendimentoAtivo ? (
          <div id="chat-ativo" className="mx-auto w-full max-w-[660px] space-y-5">
            {codigoExibidoUnico && (
              <section
                id="chat-codigo-banner"
                aria-label="Código de acesso gerado"
                className="rounded-2xl border border-[#F5DFA9] bg-[#FFF9EB] p-5 text-slate-900 shadow-sm"
              >
                <p className="text-xs font-bold uppercase tracking-wide text-[#9E6B0B]">
                  Guarde seu código de acesso (exibido uma única vez)
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  Este navegador já salvou seu acesso para retorno direto ao chat. Se precisar acessar de outro dispositivo, copie ou baixe o código abaixo:
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F5DFA9] bg-white px-4 py-3">
                  <code id="chat-codigo-valor" className="text-base font-bold tracking-wider text-[#14305B]">
                    {codigoExibidoUnico}
                  </code>
                  <div className="flex items-center gap-2">
                    <button
                      id="chat-btn-copiar"
                      type="button"
                      onClick={handleCopiar}
                      className="rounded-lg bg-[#0B2B61] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#14305B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
                    >
                      {copiado ? 'Copiado!' : 'Copiar'}
                    </button>
                    <button
                      id="chat-btn-baixar"
                      type="button"
                      onClick={handleBaixar}
                      className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#14305B] transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
                    >
                      Baixar (.txt)
                    </button>
                  </div>
                </div>
              </section>
            )}

            <section
              id="chat-ativo-card"
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_18px_45px_-18px_rgba(20,48,91,0.14)]"
            >
              <div className="h-1.5 w-full bg-gradient-to-r from-[#0B2B61] via-[#14305B] via-45% to-[#F5B027]" />

              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      CHAT DE ATENDIMENTO
                    </p>
                    <h2 className="mt-1 text-xl font-bold tracking-tight text-[#14305B]">
                      Protocolo {atendimentoAtivo.protocolo}
                    </h2>
                  </div>
                  <span
                    id="chat-status-atual"
                    className="inline-flex items-center gap-2 rounded-full border border-[#F5DFA9] bg-[#FFF6DF] px-3.5 py-1.5 text-xs font-semibold text-[#14305B]"
                  >
                    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#F5B027]" />
                    Status: {atendimentoAtivo.status}
                  </span>
                </div>

                <div className="mt-6 space-y-4">
                  <div className="flex items-start gap-4 rounded-xl border border-[#F5DFA9] bg-[#FFF9EB] p-5">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B2B61] text-[#F5B027]"
                    >
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#14305B]">
                        Acompanhamento em tempo real
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                        Seu atendimento foi registrado e está seguindo o fluxo de análise. Clique em atualizar para ver o andamento mais recente.
                      </p>
                      <p className="mt-2.5 text-[11px] font-medium text-slate-500">
                        Última atualização:{' '}
                        {new Date(atendimentoAtivo.atualizado_em).toLocaleString('pt-BR')}
                      </p>
                    </div>
                  </div>

                  {Array.isArray(atendimentoAtivo.mensagens) &&
                    atendimentoAtivo.mensagens.length > 0 && (
                      <div
                        id="chat-mensagens"
                        className="max-h-72 space-y-3 overflow-y-auto rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4"
                      >
                        {atendimentoAtivo.mensagens.map((msg) => {
                          const ehCliente = msg.autor === 'cliente';
                          const ehIa = msg.autor === 'ia';
                          return (
                            <div
                              key={msg.id}
                              className={`flex ${ehCliente ? 'justify-end' : 'justify-start'}`}
                            >
                              <div
                                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-2xs ${
                                  ehCliente
                                    ? 'rounded-br-xs bg-[#0B2B61] text-white'
                                    : ehIa
                                      ? 'rounded-bl-xs bg-[#FDF2F6] text-slate-700'
                                      : 'rounded-bl-xs bg-[#EEF2FF] text-slate-800'
                                }`}
                              >
                                <p
                                  className={`text-[11px] font-semibold ${
                                    ehCliente
                                      ? 'text-[#F5B027]'
                                      : ehIa
                                        ? 'text-[#881337]'
                                        : 'text-[#1E3A8A]'
                                  }`}
                                >
                                  {msg.autor_nome}
                                </p>
                                <p className="mt-0.5 whitespace-pre-wrap leading-relaxed">
                                  {msg.texto}
                                </p>
                                <p
                                  className={`mt-1 text-right text-[10px] ${
                                    ehCliente
                                      ? 'text-slate-300'
                                      : ehIa
                                        ? 'text-slate-400'
                                        : 'text-slate-500'
                                  }`}
                                >
                                  {new Date(msg.criado_em).toLocaleTimeString('pt-BR', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                  {(() => {
                    const encerrado =
                      atendimentoAtivo.status === 'Resolvido' ||
                      atendimentoAtivo.status === 'Encerrado';
                    return (
                      <form
                        id="chat-cliente-responder-form"
                        onSubmit={handleEnviarRespostaCliente}
                        className="flex items-center gap-2.5"
                      >
                        <input
                          id="chat-cliente-resposta-input"
                          type="text"
                          value={respostaCliente}
                          disabled={enviandoResposta || encerrado}
                          onChange={(e) => setRespostaCliente(e.target.value)}
                          placeholder={
                            encerrado
                              ? 'Atendimento encerrado.'
                              : 'Escreva uma mensagem para a equipe...'
                          }
                          className="block h-10 w-full flex-1 rounded-full border border-slate-200/80 bg-[#F6F8FB] px-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#0B2B61] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2B61]/15 disabled:opacity-60"
                        />
                        <button
                          id="chat-cliente-btn-enviar"
                          type="submit"
                          disabled={
                            enviandoResposta ||
                            !respostaCliente.trim() ||
                            encerrado
                          }
                          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#0B2B61] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#14305B] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2B61]"
                        >
                          <span>{enviandoResposta ? 'Enviando...' : 'Enviar'}</span>
                          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M22 2 11 13" />
                            <path d="M22 2 15 22l-4-9-9-4 20-7Z" />
                          </svg>
                        </button>
                      </form>
                    );
                  })()}

                  {erroConsulta && <AlertaErro mensagem={erroConsulta} />}

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <button
                      id="chat-btn-atualizar"
                      type="button"
                      disabled={carregandoStatus}
                      onClick={() => carregarStatus(atendimentoAtivo.protocolo)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0B2B61] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#14305B] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className={`h-4 w-4 ${carregandoStatus ? 'animate-spin' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                        <path d="M21 3v6h-6" />
                      </svg>
                      {carregandoStatus ? 'Atualizando...' : 'Atualizar status'}
                    </button>

                    <button
                      id="chat-btn-novo"
                      type="button"
                      onClick={handleNovoAtendimento}
                      className="text-sm font-semibold text-[#C68A13] transition-colors hover:text-[#9E6B0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
                    >
                      Iniciar novo atendimento
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        ) : (
          <div id="chat-cliente" className="mx-auto grid w-full max-w-[920px] items-start gap-6 lg:grid-cols-12">
            <section
              id="chat-form-section"
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_18px_45px_-18px_rgba(20,48,91,0.14)] lg:col-span-7"
            >
              <div className="h-1.5 w-full bg-gradient-to-r from-[#0B2B61] via-[#14305B] via-45% to-[#F5B027]" />

              <div className="p-6 sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-[#14305B]">
                      Iniciar atendimento
                    </h2>
                    <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                      Entrada sem cadastro. Ao enviar, você receberá um código de acesso único para acompanhar seu atendimento no chat.
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FEF4DC] text-[#14305B]"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 640 640">
                      <path d="M0 0h640v640H0z" fill="none" />
                      <path fill="currentColor" d="M320 128c-79 0-144.7 57.3-157.7 132.7c9.3-3 19.3-4.7 29.7-4.7h16c26.5 0 48 21.5 48 48v96c0 26.5-21.5 48-48 48h-16c-53 0-96-43-96-96v-64C96 164.3 196.3 64 320 64s224 100.3 224 224v168.1c0 66.3-53.8 120-120.1 120L336 576h-32c-26.5 0-48-21.5-48-48s21.5-48 48-48h32c26.5 0 48 21.5 48 48h40c39.8 0 72-32.2 72-72v-20.9c-14.1 8.2-30.5 12.8-48 12.8h-16c-26.5 0-48-21.5-48-48v-96c0-26.5 21.5-48 48-48h16c10.4 0 20.3 1.6 29.7 4.7c-13-75.3-78.6-132.7-157.7-132.7z" />
                    </svg>

                  </span>
                </div>

                <form id="chat-form" onSubmit={handleEnviar} className="mt-6 space-y-4" noValidate>
                  {erroGeral && <AlertaErro mensagem={erroGeral} />}

                  <div>
                    <label htmlFor="chat-nome" className="mb-1.5 block text-xs font-bold text-[#14305B]">
                      Nome
                    </label>
                    <div className="relative">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400"
                      >
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="8" r="4" />
                          <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
                        </svg>
                      </span>
                      <input
                        id="chat-nome"
                        type="text"
                        required
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        className={inputComIconeClass}
                        placeholder="Seu nome completo"
                      />
                    </div>
                    {errosCampo.nome && (
                      <p className="mt-1 text-xs font-medium text-red-700">{errosCampo.nome}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="chat-email" className="mb-1.5 block text-xs font-bold text-[#14305B]">
                      E-mail
                    </label>
                    <div className="relative">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400"
                      >
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="5" width="18" height="14" rx="2" />
                          <path d="m4 7 8 6 8-6" />
                        </svg>
                      </span>
                      <input
                        id="chat-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={inputComIconeClass}
                        placeholder="voce@exemplo.com"
                      />
                    </div>
                    {errosCampo.email && (
                      <p className="mt-1 text-xs font-medium text-red-700">{errosCampo.email}</p>
                    )}
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="chat-mensagem" className="block text-xs font-bold text-[#14305B]">
                        Como podemos ajudar?
                      </label>
                      <span className="text-xs font-medium text-slate-400">{contagem} / 5000</span>
                    </div>
                    <textarea
                      id="chat-mensagem"
                      rows={5}
                      required
                      value={mensagem}
                      onChange={(e) => setMensagem(e.target.value)}
                      className="block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14305B] focus:outline-none focus:ring-2 focus:ring-[#14305B]/15"
                      placeholder="Descreva sua solicitação ou dúvida com detalhes..."
                    />
                    {errosCampo.mensagem && (
                      <p className="mt-1 text-xs font-medium text-red-700">{errosCampo.mensagem}</p>
                    )}
                  </div>

                  <button
                    id="chat-submit"
                    type="submit"
                    disabled={enviando}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B2B61] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#14305B] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
                  >
                    <span>{enviando ? 'Enviando...' : 'Enviar e abrir chat'}</span>
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14" />
                      <path d="m13 6 6 6-6 6" />
                    </svg>
                  </button>
                </form>
              </div>
            </section>

            <aside
              id="chat-consulta-section"
              className="self-start overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_18px_45px_-18px_rgba(20,48,91,0.14)] lg:col-span-5"
            >
              <div className="h-1.5 w-full bg-gradient-to-r from-[#F7C95B] via-[#F5B027] to-[#E9A11A]" />

              <div className="p-6 sm:p-7">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold tracking-tight text-[#14305B]">
                      Já tem um código de acesso?
                    </h3>
                    <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                      Informe seu código (protocolo) para voltar direto ao acompanhamento do seu chat.
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FEF4DC] text-[#14305B]"
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="8" cy="14" r="3.5" />
                      <path d="M11.2 12.2 19 8l2 2-2.5 1.5 1 1.5-2 1.2-1-1.5-3.5 1.9" />
                    </svg>
                  </span>
                </div>

                <form
                  id="chat-consulta-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    carregarStatus(codigoConsulta);
                  }}
                  className="mt-5 space-y-3.5"
                >
                  <div>
                    <label htmlFor="consulta-codigo" className="mb-1.5 block text-xs font-bold text-[#14305B]">
                      Código de acesso
                    </label>
                    <div className="relative">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400"
                      >
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1a2 2 0 0 0 0 4v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1a2 2 0 0 0 0-4V9Z" />
                          <path d="M9 12h6" />
                        </svg>
                      </span>
                      <input
                        id="consulta-codigo"
                        type="text"
                        value={codigoConsulta}
                        onChange={(e) => setCodigoConsulta(e.target.value)}
                        placeholder="ATD-XXXXXXXXXXXX"
                        className={`${inputComIconeClass} uppercase tracking-wide`}
                      />
                    </div>
                  </div>

                  {erroConsulta && <AlertaErro mensagem={erroConsulta} />}

                  <button
                    id="chat-consulta-submit"
                    type="submit"
                    disabled={carregandoStatus || codigoConsulta.trim().length < 4}
                    className="w-full rounded-xl bg-[#0B2B61] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#14305B] disabled:cursor-not-allowed disabled:bg-[#F3F5F8] disabled:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
                  >
                    {carregandoStatus ? 'Consultando...' : 'Acessar chat'}
                  </button>
                </form>

                <div
                  id="chat-dica-codigo"
                  className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F5DFA9] bg-[#FFF9EB] px-3.5 py-3 text-xs leading-relaxed text-slate-600"
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#C68A13]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 16v-4" />
                    <path d="M12 8h.01" />
                  </svg>
                  <p>
                    O código começa com <strong className="font-bold text-[#14305B]">ATD-</strong> e é exibido logo após o envio da sua solicitação.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>

      <footer id="chat-footer" className="pt-6 pb-2 text-center text-sm text-slate-500">
        © 2026 Classify.IA. Todos os direitos reservados.
      </footer>
    </div>
  );
}
