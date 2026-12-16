import { useEffect, useState } from 'react';
import AppShell from './components/AppShell.jsx';
import { Carregando } from './components/EstadoLista.jsx';
import Navbar from './components/Navbar.jsx';
import AtendimentosPage from './pages/AtendimentosPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import { getMe, logout } from './services/auth.service.js';

function normalizarRota(pathname) {
  if (pathname === '/login' || pathname === '/dashboard') {
    return pathname;
  }
  return '/atendimentos';
}

export default function App() {
  const [rota, setRota] = useState(() => normalizarRota(window.location.pathname));
  const [usuario, setUsuario] = useState(null);
  const [verificandoSessao, setVerificandoSessao] = useState(true);
  const [buscaGlobal, setBuscaGlobal] = useState('');

  function navegar(destino) {
    const rotaNormalizada = normalizarRota(destino);
    if (window.location.pathname !== rotaNormalizada) {
      window.history.pushState({}, '', rotaNormalizada);
    }
    setBuscaGlobal('');
    setRota(rotaNormalizada);
  }

  useEffect(() => {
    const onPopState = () => {
      setRota(normalizarRota(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    let ativo = true;
    getMe()
      .then((res) => {
        if (ativo) setUsuario(res.usuario);
      })
      .catch(() => {
        if (ativo) setUsuario(null);
      })
      .finally(() => {
        if (ativo) setVerificandoSessao(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  async function handleLogout() {
    try {
      await logout();
    } finally {
      setUsuario(null);
      navegar('/atendimentos');
    }
  }

  function handleLoginSucesso(user) {
    setUsuario(user);
    navegar('/atendimentos');
  }

  if (verificandoSessao) {
    return (
      <div className="flex h-full items-center justify-center bg-[#FAF7F2] px-4">
        <Carregando mensagem="Verificando sessão..." />
      </div>
    );
  }

  const mostrarLogin = rota === '/login' || (rota === '/dashboard' && !usuario);
  const paginaNavbar = mostrarLogin ? '/login' : rota;

  if (usuario && !mostrarLogin) {
    return (
      <AppShell
        paginaAtual={rota}
        onNavegar={navegar}
        usuario={usuario}
        onLogout={handleLogout}
        busca={buscaGlobal}
        onBuscaChange={setBuscaGlobal}
      >
        {rota === '/dashboard' ? (
          <DashboardPage
            usuario={usuario}
            onNavegar={navegar}
            buscaGlobal={buscaGlobal}
          />
        ) : (
          <AtendimentosPage usuario={usuario} buscaGlobal={buscaGlobal} />
        )}
      </AppShell>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#FAF7F2] text-slate-900">
      <Navbar
        paginaAtual={paginaNavbar}
        onNavegar={navegar}
        usuario={usuario}
        onLogout={handleLogout}
      />

      <main id="main-content" className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-7xl flex-col px-4 py-6 sm:px-6">
          {mostrarLogin ? (
            <LoginPage
              onLoginSucesso={handleLoginSucesso}
              onIrParaChat={() => navegar('/atendimentos')}
            />
          ) : (
            <AtendimentosPage usuario={usuario} />
          )}
        </div>
      </main>
    </div>
  );
}
