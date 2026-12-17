import CentralAtendimentos from '../features/atendimentos/CentralAtendimentos.jsx';
import ChatCliente from '../features/chat/ChatCliente.jsx';

export default function AtendimentosPage({ usuario, buscaGlobal = '' }) {
  if (!usuario) {
    return <ChatCliente />;
  }

  return (
    <div id="atendimentos-page" className="flex min-h-0 flex-1 flex-col">
      <CentralAtendimentos usuario={usuario} buscaGlobal={buscaGlobal} />
    </div>
  );
}
