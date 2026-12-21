import { useState } from 'react';
import BrandLogo from './BrandLogo.jsx';

const PERFIL_ROTULO = {
  administrador: 'Operações · Admin',
  gestor: 'Operações · Gestor',
  revisor: 'Triagem · Revisor',
  atendente: 'Atendimento',
};

const CABECALHO_PAGINA = {
  '/dashboard': {
    titulo: 'Dashboard',
    subtitulo: 'Visão geral do atendimento com inteligência artificial',
  },
  '/atendimentos': {
    titulo: 'Atendimentos',
    subtitulo: 'Central de conversas e classificação automática em tempo real',
  },
};

function obterIniciais(nome) {
  const partes = String(nome || 'US').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'US';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export default function AppShell({
  paginaAtual,
  onNavegar,
  usuario,
  onLogout,
  busca,
  onBuscaChange,
  onAtualizar,
  children,
}) {
  const [menuAberto, setMenuAberto] = useState(false);
  const [ajudaAberta, setAjudaAberta] = useState(false);

  const infoPagina =
    CABECALHO_PAGINA[paginaAtual] || CABECALHO_PAGINA['/atendimentos'];

  function irPara(destino) {
    setMenuAberto(false);
    onNavegar(destino);
  }

  const itemNavClass = (ativo) =>
    `flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B] ${ativo
      ? 'bg-[#FDF5E6] font-semibold text-slate-900'
      : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
    }`;

  return (
    <>
      <header
        id="app-header"
        className="border-b border-slate-200/80 bg-[#F6F8FB] px-4 py-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              id="header-menu-toggle"
              type="button"
              aria-label="Abrir menu lateral"
              onClick={() => setMenuAberto(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#14305B] shadow-2xs hover:bg-slate-50 lg:hidden"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            </button>

            <div>
              <h1 id="header-titulo" className="text-[26px] font-bold leading-tight tracking-tight text-slate-900">
                {infoPagina.titulo}
              </h1>
              <p className="text-xs text-slate-500">
                {infoPagina.subtitulo}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" strokeLinecap="round" />
                </svg>
              </span>
              <input
                id="header-busca"
                type="search"
                value={busca}
                onChange={(e) => onBuscaChange(e.target.value)}
                placeholder="Buscar..."
                className="w-48 rounded-full border border-slate-200/80 bg-white py-2 pr-4 pl-9 text-xs text-slate-800 shadow-2xs placeholder:text-slate-400 focus:border-[#14305B] focus:outline-none focus:ring-2 focus:ring-[#14305B]/15 sm:w-64"
              />
            </div>

            {onAtualizar && (
              <button
                id="header-atualizar"
                type="button"
                aria-label="Atualizar página"
                title="Atualizar"
                onClick={onAtualizar}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-600 shadow-2xs transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 640 640">
                  <path d="M0 0h640v640H0z" fill="none" />
                  <path fill="currentColor" d="m500.7 138.7l11.3 10.7V96c0-17.7 14.3-32 32-32s32 14.3 32 32v128c0 17.7-14.3 32-32 32H416c-17.7 0-32-14.3-32-32s14.3-32 32-32h47.9l-7.6-7.2l-.6-.6c-75-75-196.5-75-271.5 0s-75 196.5 0 271.5s196.5 75 271.5 0q12.3-12.3 21.9-26.1c10.1-14.5 30.1-18 44.6-7.9s18 30.1 7.9 44.6c-8.5 12.2-18.2 23.8-29.1 34.7c-100 100-262.1 100-362 0s-100-262 0-362c99.9-99.9 261.7-100 361.7-.3" />
                </svg>
              </button>
            )}

            <button
              id="header-notificacoes"
              type="button"
              aria-label="Ir para fila de atendimentos"
              onClick={() => irPara('/atendimentos')}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-600 shadow-2xs transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span aria-hidden="true" className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-[#F5B027]" />
            </button>

            <button
              id="header-ajuda"
              type="button"
              aria-label="Ajuda rápida"
              aria-expanded={ajudaAberta}
              onClick={() => setAjudaAberta((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-600 shadow-2xs transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 16 16">
                <path d="M0 0h16v16H0z" fill="none" />
                <path fill="currentColor" fill-rule="evenodd" d="M4.475 5.458c-.284 0-.514-.237-.47-.517C4.28 3.24 5.576 2 7.825 2c2.25 0 3.767 1.36 3.767 3.215c0 1.344-.665 2.288-1.79 2.973c-1.1.659-1.414 1.118-1.414 2.01v.03a.5.5 0 0 1-.5.5h-.77a.5.5 0 0 1-.5-.495l-.003-.2c-.043-1.221.477-2.001 1.645-2.712c1.03-.632 1.397-1.135 1.397-2.028c0-.979-.758-1.698-1.926-1.698c-1.009 0-1.71.529-1.938 1.402c-.066.254-.278.461-.54.461h-.777ZM7.496 14c.622 0 1.095-.474 1.095-1.09c0-.618-.473-1.092-1.095-1.092c-.606 0-1.087.474-1.087 1.091S6.89 14 7.496 14" />
              </svg>

            </button>

            <span
              aria-hidden="true"
              className="hidden h-6 w-px bg-slate-200/80 sm:block"
            />

            <div id="header-usuario" className="flex items-center gap-2.5 pl-1">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B2B61] text-xs font-bold text-[#F5B027]">
                {obterIniciais(usuario?.nome)}
              </span>
              <div className="hidden text-left leading-tight sm:block">
                <p className="text-xs font-bold text-slate-900">{usuario?.nome}</p>
                <p className="text-[11px] text-slate-500">
                  {PERFIL_ROTULO[usuario?.perfil] ?? usuario?.perfil}
                </p>
              </div>
            </div>
          </div>
        </div>

        {ajudaAberta && (
          <div
            id="header-ajuda-dialog"
            role="dialog"
            aria-label="Ajuda rápida"
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F5DFA9] bg-[#FFF9EB] px-4 py-2.5 text-xs text-slate-700"
          >
            <p>
              <strong>Operação:</strong> utilize <em>Dashboard</em> para acompanhar os indicadores em tempo real e <em>Atendimentos</em> para revisar, encaminhar ou finalizar conversas.
            </p>
            <button
              id="header-ajuda-fechar"
              type="button"
              onClick={() => setAjudaAberta(false)}
              className="font-semibold text-[#14305B] underline"
            >
              Fechar
            </button>
          </div>
        )}
      </header>

      <aside
        id="sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex h-full w-56 shrink-0 flex-col justify-between overflow-hidden border-r border-slate-200/70 bg-white shadow-xl transition-transform duration-200 lg:static lg:translate-x-0 lg:shadow-none ${menuAberto ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div>
          <div className="flex items-start justify-between px-5 pt-5 pb-4">
            <div>
              <button
                id="sidebar-brand"
                type="button"
                onClick={() => irPara('/atendimentos')}
                className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
              >
                <BrandLogo size="sm" />
              </button>
            </div>

            <button
              id="sidebar-fechar"
              type="button"
              aria-label="Fechar menu lateral"
              onClick={() => setMenuAberto(false)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <nav aria-label="Menu principal" className="mt-1 space-y-1 px-3">
            <button
              id="sidebar-dashboard"
              type="button"
              onClick={() => irPara('/dashboard')}
              className={itemNavClass(paginaAtual === '/dashboard')}
            >
              <svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" height="16" width="16">
                <path fill-rule="evenodd" clip-rule="evenodd" d="M4 2c-1.10457 0 -2 0.89543 -2 2v8c0 1.1046 0.89543 2 2 2h8c1.1046 0 2 -0.8954 2 -2V4c0 -1.10457 -0.8954 -2 -2 -2zm0.75 7c-0.41421 0 -0.75 0.33579 -0.75 0.75v1.5c0 0.4142 0.33579 0.75 0.75 0.75s0.75 -0.3358 0.75 -0.75v-1.5c0 -0.41421 -0.33579 -0.75 -0.75 -0.75m2.5 -1.75c0 -0.41421 0.33579 -0.75 0.75 -0.75s0.75 0.33579 0.75 0.75v4c0 0.4142 -0.33579 0.75 -0.75 0.75s-0.75 -0.3358 -0.75 -0.75zm4 -3.25c-0.4142 0 -0.75 0.33579 -0.75 0.75v6.5c0 0.4142 0.3358 0.75 0.75 0.75s0.75 -0.3358 0.75 -0.75v-6.5c0 -0.41421 -0.3358 -0.75 -0.75 -0.75" fill="#000000" stroke-width="1"></path>
              </svg>


              <span>Dashboard</span>
            </button>

            <button
              id="sidebar-atendimentos"
              type="button"
              onClick={() => irPara('/atendimentos')}
              className={itemNavClass(paginaAtual === '/atendimentos')}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="1.25em" height="1.25em" viewBox="0 0 640 640">
                <path d="M0 0h640v640H0z" fill="none" />
                <path fill="currentColor" d="M320 128c-79 0-144.7 57.3-157.7 132.7c9.3-3 19.3-4.7 29.7-4.7h16c26.5 0 48 21.5 48 48v96c0 26.5-21.5 48-48 48h-16c-53 0-96-43-96-96v-64C96 164.3 196.3 64 320 64s224 100.3 224 224v168.1c0 66.3-53.8 120-120.1 120L336 576h-32c-26.5 0-48-21.5-48-48s21.5-48 48-48h32c26.5 0 48 21.5 48 48h40c39.8 0 72-32.2 72-72v-20.9c-14.1 8.2-30.5 12.8-48 12.8h-16c-26.5 0-48-21.5-48-48v-96c0-26.5 21.5-48 48-48h16c10.4 0 20.3 1.6 29.7 4.7c-13-75.3-78.6-132.7-157.7-132.7z" />
              </svg>

              <span>Atendimentos</span>
            </button>
          </nav>
        </div>

        <div className="space-y-1 border-t border-slate-100 px-3 py-3">
          <button
            id="sidebar-suporte"
            type="button"
            onClick={() => setAjudaAberta((prev) => !prev)}
            className={itemNavClass(ajudaAberta)}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-slate-600"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4" />
              <path d="M12 17h.01" />
            </svg>
            <span>Suporte</span>
          </button>

          <button
            id="sidebar-sair"
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-4 w-4 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
            <span>Sair</span>
          </button>
        </div>
      </aside>

      <div
        id="app-body"
        className={`flex min-h-0 flex-col bg-[#F6F8FB] px-12 py-8 ${paginaAtual === '/atendimentos'
          ? 'overflow-y-auto lg:overflow-hidden'
          : 'overflow-y-auto'
          }`}
      >
        <main
          id="main-content"
          className={`flex flex-1 flex-col px-4 py-4 sm:px-6 lg:px-8 ${paginaAtual === '/atendimentos' ? 'min-h-0 lg:overflow-hidden' : ''
            }`}
        >
          {children}
        </main>

        <footer
          id="app-footer"
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 px-4 py-3 text-[11px] text-slate-500 sm:px-6 lg:px-8"
        >
          <p>© 2026 Classify.IA. Todos os direitos reservados.</p>
          <div className="flex items-center gap-3">
            <span>Privacidade</span>
            <span className="text-slate-300">|</span>
            <span>Termos de uso</span>
            <span className="text-slate-300">|</span>
            <span>Suporte</span>
          </div>
        </footer>
      </div>
    </>
  );
}
