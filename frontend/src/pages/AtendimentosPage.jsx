import CentralAtendimentos from '../features/atendimentos/CentralAtendimentos.jsx';

export default function AtendimentosPage({ usuario, buscaGlobal = '', refreshKey = 0 }) {
  return (
    <div id="atendimentos-page" className="flex min-h-0 flex-1 flex-col">
      <CentralAtendimentos
        usuario={usuario}
        buscaGlobal={buscaGlobal}
        refreshKey={refreshKey}
      />
    </div>
  );
}
