const ESTILOS_STATUS = {
  RECEBIDO: 'bg-slate-100 text-slate-800 border-slate-300',
  CLASSIFICANDO: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  AGUARDANDO_IA: 'bg-amber-100 text-amber-900 border-amber-300',
  EM_REVISAO: 'bg-purple-100 text-purple-900 border-purple-300',
  ENCAMINHADO: 'bg-blue-100 text-blue-900 border-blue-300',
  EM_ATENDIMENTO: 'bg-cyan-100 text-cyan-900 border-cyan-300',
  RESOLVIDO: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  DESCARTADO: 'bg-zinc-200 text-zinc-800 border-zinc-400',
};

const ROTULOS_STATUS = {
  RECEBIDO: 'Recebido',
  CLASSIFICANDO: 'Classificando',
  AGUARDANDO_IA: 'Aguardando IA',
  EM_REVISAO: 'Em revisão',
  ENCAMINHADO: 'Encaminhado',
  EM_ATENDIMENTO: 'Em atendimento',
  RESOLVIDO: 'Resolvido',
  DESCARTADO: 'Descartado',
};

export default function StatusBadge({ status }) {
  const classe = ESTILOS_STATUS[status] ?? 'bg-slate-100 text-slate-800 border-slate-300';
  const rotulo = ROTULOS_STATUS[status] ?? status;

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${classe}`}
    >
      {rotulo}
    </span>
  );
}

