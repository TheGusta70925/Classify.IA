const ESTILOS_PRIORIDADE = {
  urgente: {
    texto: 'Urgente',
    classe: 'bg-red-100 text-red-900 border-red-300',
  },
  alta: {
    texto: 'Alta',
    classe: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  normal: {
    texto: 'Normal',
    classe: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  baixa: {
    texto: 'Baixa',
    classe: 'bg-slate-100 text-slate-800 border-slate-300',
  },
};

export default function PrioridadeBadge({ prioridade }) {
  const cfg = ESTILOS_PRIORIDADE[prioridade] ?? ESTILOS_PRIORIDADE.normal;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.classe}`}
    >
      Prioridade: {cfg.texto}
    </span>
  );
}

