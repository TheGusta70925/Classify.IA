import { useState } from 'react';
import BrandLogo from './BrandLogo.jsx';

const PERFIL_ROTULO = {
  administrador: 'Administrador',
  gestor: 'Gestor',
  revisor: 'Revisor',
  atendente: 'Atendente',
};

export default function Navbar({
  paginaAtual,
  onNavegar,
  usuario,
  onLogout,
}) {
  const [ajudaAberta, setAjudaAberta] = useState(false);

  const linkBase =
    'inline-flex h-9 items-center rounded-xl px-5 text-base font-semibold leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]';

  const estiloLink = (pagina) =>
    paginaAtual === pagina
      ? `${linkBase} bg-[#14305B] text-white`
      : `${linkBase} text-[#14305B] hover:bg-slate-200/70`;

  return (
    <header id="navbar" className="relative bg-transparent">
      <div className="grid h-16 w-full grid-cols-3 items-center gap-4 px-8">
        <div className="flex items-center justify-self-start">
          <button
            id="nav-brand"
            type="button"
            onClick={() => onNavegar('/atendimentos')}
            className="inline-flex items-center text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
          >
            <BrandLogo size="sm" />
          </button>
        </div>

        <nav
          id="nav-links"
          aria-label="Páginas principais"
          className="flex items-center justify-center gap-4 justify-self-center"
        >
          {!usuario && (
            <button
              id="nav-login"
              type="button"
              onClick={() => onNavegar('/login')}
              className={estiloLink('/login')}
            >
              Login
            </button>
          )}
          <button
            id="nav-atendimentos"
            type="button"
            onClick={() => onNavegar('/atendimentos')}
            className={estiloLink('/atendimentos')}
          >
            Atendimentos
          </button>
          {usuario && paginaAtual !== '/login' && (
            <button
              id="nav-dashboard"
              type="button"
              onClick={() => onNavegar('/dashboard')}
              className={estiloLink('/dashboard')}
            >
              Dashboard
            </button>
          )}
        </nav>

        <div className="flex items-center gap-3 justify-self-end">
          <button
            id="nav-ajuda"
            type="button"
            onClick={() => setAjudaAberta((prev) => !prev)}
            aria-expanded={ajudaAberta}
            className="inline-flex h-9 items-center rounded-xl px-3.5 text-base font-semibold text-[#14305B] transition-colors hover:bg-slate-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
          >
            Ajuda
          </button>

          {usuario && paginaAtual !== '/login' && (
            <div id="nav-usuario" className="flex items-center gap-3">
              <div className="text-right text-sm leading-tight">
                <p className="font-semibold text-[#14305B]">{usuario.nome}</p>
                <p className="text-slate-600">
                  {PERFIL_ROTULO[usuario.perfil] ?? usuario.perfil}
                </p>
              </div>
              <button
                id="nav-logout"
                type="button"
                onClick={onLogout}
                className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
              >
                Sair
              </button>
            </div>
          )}
        </div>
      </div>

      {ajudaAberta && (
        <div
          id="nav-ajuda-dialog"
          role="dialog"
          aria-label="Ajuda rápida"
          className="border-t border-slate-200 bg-[#FDFBF7] px-4 py-3 text-xs text-slate-700 sm:px-6"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <p>
              <strong>Clientes:</strong> acesse <em>Atendimentos</em> para enviar sua mensagem sem cadastro e guarde o código de acesso gerado.{' '}
              <strong>Equipe:</strong> entre em <em>Login</em> para operar as filas de revisão e setores.
            </p>
            <button
              id="nav-ajuda-fechar"
              type="button"
              onClick={() => setAjudaAberta(false)}
              className="font-semibold text-[#14305B] underline"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
