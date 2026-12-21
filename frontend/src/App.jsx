import { useEffect, useState } from 'react';
import AppShell from './components/AppShell.jsx';
import { Carregando } from './components/EstadoLista.jsx';
import Navbar from './components/Navbar.jsx';
import ChatCliente from './features/chat/ChatCliente.jsx';
import AdminPage from './pages/AdminPage.jsx';
import AtendimentosPage from './pages/AtendimentosPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SuportePage from './pages/SuportePage.jsx';
import { getMe, logout } from './services/auth.service.js';

function normalizarRota(pathname) {
  if (
    pathname === '/login' ||
    pathname === '/dashboard' ||
    pathname === '/admin' ||
    pathname === '/suporte'
  ) {
    return pathname;
  }
  return '/atendimentos';
}

function rotaInicialUsuario(usuario) {
  if (usuario?.perfil === 'administrador' || usuario?.perfil === 'gestor') {
    return '/dashboard';
  }
  return '/atendimentos';
}

export default function App() {
  const [rota, setRota] = useState(() => normalizarRota(window.location.pathname));
  const [abaPublica, setAbaPublica] = useState('login');
  const [usuario, setUsuario] = useState(null);
  const [verificandoSessao, setVerificandoSessao] = useState(true);
  const [buscaGlobal, setBuscaGlobal] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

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

  useEffect(() => {
    if (verificandoSessao) return;

    if (usuario && rota === '/login') {
      const destino = rotaInicialUsuario(usuario);
      window.history.replaceState({}, '', destino);
      setRota(destino);
      return;
    }

    if (!usuario && rota !== '/login') {
      window.history.replaceState({}, '', '/login');
      setRota('/login');
    }
  }, [verificandoSessao, usuario, rota]);

  async function handleLogout() {
    try {
      await logout();
    } finally {
      setUsuario(null);
      setAbaPublica('login');
      navegar('/login');
    }
  }

  function handleLoginSucesso(user) {
    setUsuario(user);
    setAbaPublica('login');
    navegar(rotaInicialUsuario(user));
  }

  if (verificandoSessao) {
    return (
      <div className="flex h-full items-center justify-center bg-[#FAF7F2] px-4">
        <Carregando mensagem="Verificando sessão..." />
      </div>
    );
  }

  if (usuario) {
    const rotaAtiva = rota === '/login' ? rotaInicialUsuario(usuario) : rota;
    return (
      <AppShell
        paginaAtual={rotaAtiva}
        onNavegar={navegar}
        usuario={usuario}
        onLogout={handleLogout}
        busca={buscaGlobal}
        onBuscaChange={setBuscaGlobal}
        onAtualizar={() => setRefreshKey((k) => k + 1)}
      >
        {rotaAtiva === '/dashboard' ? (
          <DashboardPage
            usuario={usuario}
            onNavegar={navegar}
            buscaGlobal={buscaGlobal}
            refreshKey={refreshKey}
          />
        ) : rotaAtiva === '/admin' && usuario.perfil === 'administrador' ? (
          <AdminPage refreshKey={refreshKey} />
        ) : rotaAtiva === '/suporte' ? (
          <SuportePage />
        ) : (
          <AtendimentosPage
            usuario={usuario}
            buscaGlobal={buscaGlobal}
            refreshKey={refreshKey}
          />
        )}
      </AppShell>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#FAF7F2] text-slate-900">
      <Navbar
        paginaAtual={abaPublica === 'chat' ? '/atendimentos' : '/login'}
        onNavegar={(destino) =>
          setAbaPublica(destino === '/atendimentos' ? 'chat' : 'login')
        }
        usuario={null}
        onLogout={handleLogout}
      />

      <main id="main-content" className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-7xl flex-col px-4 py-6 sm:px-6">
          {abaPublica === 'chat' ? (
            <ChatCliente />
          ) : (
            <LoginPage
              onLoginSucesso={handleLoginSucesso}
              onIrParaChat={() => setAbaPublica('chat')}
            />
          )}
        </div>
      </main>
    </div>
  );
}
