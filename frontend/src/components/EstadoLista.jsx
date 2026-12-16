export function Carregando({ mensagem = 'Carregando...' }) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-3 rounded-lg border border-slate-200 bg-white p-8 text-sm text-slate-700"
    >
      <span
        aria-hidden="true"
        className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800"
      />
      <span>{mensagem}</span>
    </div>
  );
}

export function FilaVazia({ titulo, descricao }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
      <p className="text-sm font-semibold text-slate-900">{titulo}</p>
      {descricao && <p className="mt-1 text-sm text-slate-600">{descricao}</p>}
    </div>
  );
}

export function AlertaErro({ mensagem, onTentarNovamente }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900"
    >
      <span>{mensagem}</span>
      {onTentarNovamente && (
        <button
          type="button"
          onClick={onTentarNovamente}
          className="rounded-md border border-red-400 bg-white px-3 py-1.5 text-xs font-semibold text-red-900 hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700"
        >
          Tentar novamente
        </button>
      )}
    </div>
  );
}

