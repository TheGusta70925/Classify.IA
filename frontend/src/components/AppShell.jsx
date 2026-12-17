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
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="hidden h-3.5 w-3.5 text-slate-400 sm:block"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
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
              <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 512 512">
                <path d="M0 0h512v512H0z" fill="none" />
                <path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="32" d="M32 32v432a16 16 0 0 0 16 16h432" />
                <rect width="80" height="192" x="96" y="224" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="32" rx="20" ry="20" />
                <rect width="80" height="240" x="240" y="176" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="32" rx="20" ry="20" />
                <rect width="80" height="304" x="383.64" y="112" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="32" rx="20" ry="20" />
              </svg>


              <span>Dashboard</span>
            </button>

            <button
              id="sidebar-atendimentos"
              type="button"
              onClick={() => irPara('/atendimentos')}
              className={itemNavClass(paginaAtual === '/atendimentos')}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24">
                <path d="M0 0h24v24H0z" fill="none" />
                <g fill="none">
                  <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12.78 22.34h.18c3.78 0 5.66 0 6.83-1.17s1.17-3.07 1.17-6.88" />
                  <path stroke="currentColor" stroke-linecap="round" stroke-width="1.5" d="M2.99 14.58v-4.7c0-5.17 4.51-8.22 8.97-8.22s9 3.06 9 8.23v4.69" />
                  <path fill="currentColor" d="M8 18.58c.24 0 .36 0 .46-.02a1 1 0 0 0 .78-.78c.02-.1.02-.21.02-.45v-5.67c0-.24 0-.36-.02-.46a1 1 0 0 0-.78-.78c-.1-.02-.22-.02-.45-.02H6.92a4 4 0 0 0-3.93 3.93v.32a4 4 0 0 0 4.1 3.93z" />
                  <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M2.99 14.5v.5a4 4 0 0 0 4.29 3.77h.65a1.5 1.5 0 0 0 1.32-1.33l.01-.38v-5.53a1.5 1.5 0 0 0-1.33-1.33H6.76A4 4 0 0 0 3 13.98z" />
                  <path fill="currentColor" d="M16.64 18.38h.16a4 4 0 0 0 3.93-3.92v-.33a4 4 0 0 0-3.93-3.93h-1.09c-.24 0-.35 0-.45.02a1 1 0 0 0-.78.78c-.02.1-.02.22-.02.46v5.67c0 .24 0 .36.02.45c.08.4.38.7.78.78c.1.02.21.02.45.02z" />
                  <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M14.7 16.87v-5.53A1.5 1.5 0 0 1 16.03 10h1.16a4 4 0 0 1 3.77 4.28v.52a4 4 0 0 1-3.77 3.77h-1.16a1.5 1.5 0 0 1-1.33-1.33z" />
                </g>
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
