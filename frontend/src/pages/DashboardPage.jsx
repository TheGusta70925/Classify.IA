import { useEffect, useMemo, useState } from 'react';
import { AlertaErro, Carregando } from '../components/EstadoLista.jsx';
import PrioridadeBadge from '../components/PrioridadeBadge.jsx';
import {
  listarAtendimentos,
  listarSetoresAtivos,
} from '../services/atendimentos.service.js';
import { formatarTempoEspera } from '../utils/tempo.js';

const CATEGORIAS_CONFIG = [
  { key: 'sugestao', rotulo: 'Sugestão', cor: '#1E40AF', icone: 'alert' },
  { key: 'solicitacao', rotulo: 'Solicitação', cor: '#2E6B4E', icone: 'check' },
  { key: 'informacao', rotulo: 'Informação', cor: '#E5A93B', icone: 'tag' },
  { key: 'problema', rotulo: 'Problema', cor: '#6E1E3A', icone: 'headset' },
  { key: 'pendente', rotulo: 'Outros', cor: '#94A3B8', icone: 'help' },
];

const CORES_SETOR = ['#2557A7', '#7F9C90', '#6E1E3A', '#F3B43F', '#0F766E'];

const ESTILOS_STATUS_TABELA = {
  RESOLVIDO: { rotulo: 'Resolvido', pill: 'bg-emerald-50 text-emerald-700', dot: '#16A34A' },
  EM_ATENDIMENTO: { rotulo: 'Em andamento', pill: 'bg-amber-50 text-amber-800', dot: '#D97706' },
  ENCAMINHADO: { rotulo: 'Encaminhado', pill: 'bg-blue-50 text-blue-700', dot: '#2563EB' },
  EM_REVISAO: { rotulo: 'Em revisão', pill: 'bg-rose-50 text-rose-700', dot: '#BE185D' },
  AGUARDANDO_IA: { rotulo: 'Pendente', pill: 'bg-amber-50 text-amber-700', dot: '#EAB308' },
  RECEBIDO: { rotulo: 'Recebido', pill: 'bg-slate-100 text-slate-700', dot: '#64748B' },
  DESCARTADO: { rotulo: 'Descartado', pill: 'bg-slate-100 text-slate-600', dot: '#64748B' },
};

function formatarHora(dataIso) {
  if (!dataIso) return '—';
  return new Date(dataIso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function obterIniciais(nome) {
  const partes = String(nome || 'CL').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'CL';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

function rotuloCategoria(cat) {
  const mapa = {
    problema: 'Problema',
    solicitacao: 'Solicitação',
    informacao: 'Informação',
    sugestao: 'Sugestão',
  };
  return mapa[cat] || 'Em classificação';
}

function IconeCategoria({ tipo, className = 'h-3.5 w-3.5' }) {
  if (tipo === 'check') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="m5 12 4.5 4.5L19 7" />
      </svg>
    );
  }
  if (tipo === 'tag') {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" className={className} width="1em" height="1em" viewBox="0 0 16 16">
        <path d="M0 0h16v16H0z" fill="none" />
        <path fill="currentColor" d="m9.708 6.075l-3.024.379l-.108.502l.595.108c.387.093.464.232.38.619l-.975 4.577c-.255 1.183.14 1.74 1.067 1.74c.72 0 1.554-.332 1.933-.789l.116-.549c-.263.232-.65.325-.905.325c-.363 0-.494-.255-.402-.704zm.091-2.755a1.32 1.32 0 1 1-2.64 0a1.32 1.32 0 0 1 2.64 0" />
      </svg>
    );
  }
  if (tipo === 'alert') {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" className={className} width="1em" height="1em" viewBox="0 0 24 24">
        <path d="M0 0h24v24H0z" fill="none" />
        <g fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5">
          <path d="M9 17.75h6v1a3 3 0 1 1-6 0zm9.5-8.5c0 2.034-.798 3.487-1.772 4.672c-.687.835-1.03 1.253-1.188 1.587c-.159.334-.237.728-.395 1.515L15 17.75H9l-.264-1.317c-.111-.56-.167-.84-.289-1.081c-.12-.241-.34-.485-.78-.973C6.522 13.11 5.5 11.553 5.5 9.25c0-3.855 2.634-7 6.5-7s6.5 3.145 6.5 7Z" />
          <path stroke-linecap="round" d="M8.552 8.25c.228-1.362 1.19-2.463 2.45-2.85m10.497 8.212l-.714-.294M21.5 3.32l-.714.293M2.501 13.75l.714-.294M2.5 3.457l.714.293" />
        </g>
      </svg>
    );
  }
  if (tipo === 'help') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4" />
        <path d="M12 17h.01" />
      </svg>
    );
  }
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="1.25em" height="1.25em" viewBox="0 0 640 640">
      <path d="M0 0h640v640H0z" fill="none" />
      <path fill="currentColor" d="M320 128c-79 0-144.7 57.3-157.7 132.7c9.3-3 19.3-4.7 29.7-4.7h16c26.5 0 48 21.5 48 48v96c0 26.5-21.5 48-48 48h-16c-53 0-96-43-96-96v-64C96 164.3 196.3 64 320 64s224 100.3 224 224v168.1c0 66.3-53.8 120-120.1 120L336 576h-32c-26.5 0-48-21.5-48-48s21.5-48 48-48h32c26.5 0 48 21.5 48 48h40c39.8 0 72-32.2 72-72v-20.9c-14.1 8.2-30.5 12.8-48 12.8h-16c-26.5 0-48-21.5-48-48v-96c0-26.5 21.5-48 48-48h16c10.4 0 20.3 1.6 29.7 4.7c-13-75.3-78.6-132.7-157.7-132.7z" />
    </svg>
  );
}

function gerarSerieVolume(itens, dias) {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const slots = [];
  const passo = dias === 7 ? 1 : dias === 30 ? 5 : 15;
  const totalPontos = Math.ceil(dias / passo);

  for (let i = totalPontos - 1; i >= 0; i -= 1) {
    const fim = new Date(hoje);
    fim.setDate(hoje.getDate() - i * passo);
    const inicio = new Date(fim);
    inicio.setDate(fim.getDate() - (passo - 1));

    const label =
      dias === 7
        ? fim.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')
        : fim.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

    const valor = itens.filter((item) => {
      if (!item.criado_em) return false;
      const d = new Date(item.criado_em);
      d.setHours(0, 0, 0, 0);
      return d >= inicio && d <= fim;
    }).length;

    slots.push({ label, valor });
  }

  return slots;
}

function gerarCurvaSuave(pontos) {
  if (pontos.length === 0) return '';
  if (pontos.length === 1) return `M ${pontos[0].x.toFixed(1)} ${pontos[0].y.toFixed(1)}`;
  let path = `M ${pontos[0].x.toFixed(1)} ${pontos[0].y.toFixed(1)}`;
  for (let i = 0; i < pontos.length - 1; i += 1) {
    const p0 = pontos[i];
    const p1 = pontos[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    path += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return path;
}

function GraficoVolumeSVG({ serie }) {
  const width = 460;
  const height = 185;
  const padLeft = 32;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 28;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxBruto = Math.max(...serie.map((s) => s.valor), 1);
  const maxEscala = Math.max(4, Math.ceil(maxBruto / 4) * 4);

  const pontos = serie.map((ponto, idx) => {
    const x =
      serie.length === 1
        ? padLeft + chartW / 2
        : padLeft + (idx / (serie.length - 1)) * chartW;
    const y = padTop + chartH - (ponto.valor / maxEscala) * chartH;
    return { ...ponto, x, y };
  });

  const curvaPath = gerarCurvaSuave(pontos);
  const areaPath =
    pontos.length > 0
      ? `${curvaPath} L ${pontos[pontos.length - 1].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${pontos[0].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`
      : '';

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-48 w-full" aria-label="Gráfico de volume de atendimentos">
      <defs>
        <linearGradient id="dash-volume-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {ticks.map((frac) => {
        const y = padTop + chartH * (1 - frac);
        const val = Math.round(maxEscala * frac);
        return (
          <g key={frac}>
            <line
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="#E2E8F0"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
            <text
              x={padLeft - 8}
              y={y + 3}
              textAnchor="end"
              className="fill-slate-400 text-[10px]"
            >
              {val}
            </text>
          </g>
        );
      })}

      {areaPath && <path d={areaPath} fill="url(#dash-volume-grad)" />}
      {curvaPath && (
        <path
          d={curvaPath}
          fill="none"
          stroke="#1D4ED8"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      )}

      {pontos.map((p, idx) => (
        <g key={`${p.label}-${idx}`}>
          <circle cx={p.x} cy={p.y} r="3.2" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.5" />
          <text
            x={p.x}
            y={height - 8}
            textAnchor="middle"
            className="fill-slate-400 text-[10px] capitalize"
          >
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function GraficoDonutSetores({ segmentos, total }) {
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  let acumulado = 0;

  return (
    <svg viewBox="0 0 144 144" className="h-40 w-40 shrink-0" aria-label="Distribuição por setor">
      <circle
        cx="72"
        cy="72"
        r={radius}
        fill="none"
        stroke="#F1F5F9"
        strokeWidth="22"
      />
      {total > 0 &&
        segmentos.map((seg) => {
          const dash = (seg.quantidade / total) * circumference;
          const offset = -acumulado;
          acumulado += dash;
          return (
            <circle
              key={seg.codigo}
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke={seg.cor}
              strokeWidth="22"
              strokeDasharray={`${Math.max(0, dash - 2)} ${circumference}`}
              strokeDashoffset={offset}
              transform="rotate(-90 72 72)"
            />
          );
        })}
      <text
        x="72"
        y="70"
        textAnchor="middle"
        className="fill-slate-900 text-[22px] font-bold"
      >
        {total}
      </text>
      <text
        x="72"
        y="86"
        textAnchor="middle"
        className="fill-slate-500 text-[10px]"
      >
        atendimentos
      </text>
    </svg>
  );
}

export default function DashboardPage({ usuario, onNavegar, buscaGlobal = '' }) {
  const [itens, setItens] = useState([]);
  const [totalGeral, setTotalGeral] = useState(0);
  const [setores, setSetores] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [periodoDias, setPeriodoDias] = useState(7);

  async function carregarDados() {
    setCarregando(true);
    setErro('');
    try {
      const [atendimentosRes, setoresRes] = await Promise.all([
        listarAtendimentos({ limite: 100 }),
        listarSetoresAtivos(),
      ]);
      setItens(atendimentosRes.itens || []);
      setTotalGeral(atendimentosRes.total ?? (atendimentosRes.itens || []).length);
      setSetores(setoresRes.itens || []);
    } catch (err) {
      setErro(err.mensagem || 'Não foi possível carregar os indicadores.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  const metricas = useMemo(() => {
    const total = totalGeral || itens.length;
    const resolvidos = itens.filter((i) => i.status === 'RESOLVIDO').length;
    const emRevisao = itens.filter(
      (i) => i.status === 'EM_REVISAO' || i.status === 'AGUARDANDO_IA'
    ).length;
    const emAtendimento = itens.filter(
      (i) => i.status === 'EM_ATENDIMENTO' || i.status === 'ENCAMINHADO'
    ).length;
    const abertos = itens.filter(
      (i) => i.status !== 'RESOLVIDO' && i.status !== 'DESCARTADO'
    ).length;
    const classificados = itens.filter((i) => Boolean(i.categoria || i.setor_id)).length;
    const reclamacoes = itens.filter((i) => Boolean(i.reclamacao)).length;
    const pctClassificados =
      itens.length > 0 ? ((classificados / itens.length) * 100).toFixed(1) : '0,0';
    const pctRevisao =
      itens.length > 0 ? ((emRevisao / itens.length) * 100).toFixed(1) : '0,0';

    const categorias = CATEGORIAS_CONFIG.map((cfg) => {
      const qtd =
        cfg.key === 'pendente'
          ? itens.filter((i) => !i.categoria).length
          : itens.filter((i) => i.categoria === cfg.key).length;
      const pct = itens.length > 0 ? ((qtd / itens.length) * 100).toFixed(1) : '0,0';
      const barra = itens.length > 0 ? Math.round((qtd / itens.length) * 100) : 0;
      return { ...cfg, quantidade: qtd, pct: String(pct).replace('.', ','), barra };
    });

    const mapaSetor = new Map(setores.map((s) => [s.id, s]));
    const contagemSetores = new Map();
    for (const item of itens) {
      const s = item.setor_id ? mapaSetor.get(item.setor_id) : null;
      const codigo = s ? s.departamento_nome || s.codigo : 'Aguardando setor';
      contagemSetores.set(codigo, (contagemSetores.get(codigo) || 0) + 1);
    }
    const segmentosSetor = Array.from(contagemSetores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([codigo, quantidade], idx) => ({
        codigo,
        quantidade,
        pct: itens.length > 0 ? Math.round((quantidade / itens.length) * 100) : 0,
        cor: CORES_SETOR[idx % CORES_SETOR.length],
      }));

    const recentesOrdenados = [...itens].sort(
      (a, b) => new Date(b.criado_em || 0) - new Date(a.criado_em || 0)
    );

    const serieVolume = gerarSerieVolume(itens, periodoDias);

    return {
      total,
      resolvidos,
      emRevisao,
      emAtendimento,
      abertos,
      classificados,
      reclamacoes,
      pctClassificados: String(pctClassificados).replace('.', ','),
      pctRevisao: String(pctRevisao).replace('.', ','),
      categorias,
      segmentosSetor,
      recentesOrdenados,
      serieVolume,
    };
  }, [itens, totalGeral, setores, periodoDias]);

  const tabelaFiltrada = useMemo(() => {
    const termo = buscaGlobal.trim().toLowerCase();
    const base = metricas.recentesOrdenados;
    if (!termo) return base.slice(0, 4);
    return base
      .filter(
        (i) =>
          (i.nome || '').toLowerCase().includes(termo) ||
          (i.protocolo || '').toLowerCase().includes(termo) ||
          (i.assunto || '').toLowerCase().includes(termo)
      )
      .slice(0, 6);
  }, [buscaGlobal, metricas.recentesOrdenados]);

  if (carregando) {
    return (
      <section id="dashboard-page" className="py-10">
        <Carregando mensagem="Carregando painel de indicadores..." />
      </section>
    );
  }

  return (
    <section id="dashboard-page" className="space-y-5">
      {erro && <AlertaErro mensagem={erro} onTentarNovamente={carregarDados} />}

      {/* Linha 1: 4 KPIs */}
      <div id="dashboard-kpis" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-2xl border border-slate-200/80 border-t-[3px] border-t-[#1D4ED8] bg-gradient-to-b from-[#F4F8FF] to-white p-5 shadow-[0_8px_24px_-16px_rgba(20,48,91,0.18)]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100/80 text-[#1D4ED8]">
              <IconeCategoria tipo="headset" className="h-4 w-4" />
            </span>
            <p className="text-xs font-semibold text-slate-700">Atendimentos</p>
          </div>
          <p className="mt-4 text-[30px] font-bold leading-none tracking-tight text-slate-900">
            {metricas.total}
          </p>
          <p className="mt-2 text-[11px] text-slate-500">
            {metricas.abertos} em aberto no momento
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200/80 border-t-[3px] border-t-[#F5B027] bg-gradient-to-b from-[#FFFBF0] to-white p-5 shadow-[0_8px_24px_-16px_rgba(20,48,91,0.18)]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FEF4DC] text-[#C68A13]">
              <svg xmlns="http://www.w3.org/2000/svg" width="1.25em" height="1.25em" viewBox="0 0 24 24">
                <path d="M0 0h24v24H0z" fill="none" />
                <g fill="none">
                  <path fill="currentColor" d="M15.99 4.02c-.37.94 0 2.39.24 3.13c.1.3.36.52.67.58c.75.13 2.18.3 3.09-.1a5.4 5.4 0 0 0 1.82-1.75a.9.9 0 0 0-.15-1.2L19.01 2.2a.9.9 0 0 0-1.13-.12c-.63.41-1.58 1.14-1.9 1.94" opacity=".2" />
                  <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12.06 5.98A6.03 6.03 0 1 0 18.1 12" />
                  <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12.06 1.76A10.24 10.24 0 1 0 22.31 12" />
                  <path fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M13.62 12a1.55 1.55 0 1 1-3.1 0a1.55 1.55 0 0 1 3.1 0" />
                  <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="m16.41 7.65l-3.14 3.15m2.72-6.78c-.3.77-.11 1.86.1 2.64c.12.44.18.66.4.86s.46.23.91.28c.78.1 1.86.16 2.59-.18c.48-.21.95-.66 1.33-1.1c.44-.53.66-.79.64-1.19s-.3-.66-.88-1.2l-1.55-1.45c-.51-.48-.77-.72-1.14-.73s-.6.17-1.09.54c-.53.41-1.09.95-1.31 1.53" />
                </g>
              </svg>

            </span>
            <p className="text-xs font-semibold text-slate-700">Classificados pela IA</p>
          </div>
          <p className="mt-4 text-[30px] font-bold leading-none tracking-tight text-slate-900">
            {metricas.pctClassificados}%
          </p>
          <p className="mt-2 text-[11px] text-slate-500">
            {metricas.classificados} de {itens.length} registros
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200/80 border-t-[3px] border-t-[#2E7D5B] bg-gradient-to-b from-[#F3FAF6] to-white p-5 shadow-[0_8px_24px_-16px_rgba(20,48,91,0.18)]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100/80 text-[#2E7D5B]">
              <svg viewBox="0 0 24 24" className="h-5.5 w-5.5" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" strokeLinecap="round" />
              </svg>
            </span>
            <p className="text-xs font-semibold text-slate-700">Resolvidos</p>
          </div>
          <p className="mt-4 text-[30px] font-bold leading-none tracking-tight text-slate-900">
            {metricas.resolvidos}
          </p>
          <p className="mt-2 text-[11px] text-slate-500">
            {metricas.emAtendimento} em andamento
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200/80 border-t-[3px] border-t-[#881337] bg-gradient-to-b from-[#FDF4F7] to-white p-5 shadow-[0_8px_24px_-16px_rgba(20,48,91,0.18)]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-100/80 text-[#881337]">
              <svg width="20" height="20" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M18 8L16.75 5.25L14 4L16.75 2.75L18 0L19.25 2.75L22 4L19.25 5.25L18 8ZM18 22L16.75 19.25L14 18L16.75 16.75L18 14L19.25 16.75L22 18L19.25 19.25L18 22ZM8 19L5.5 13.5L0 11L5.5 8.5L8 3L10.5 8.5L16 11L10.5 13.5L8 19ZM8 14.15L9 12L11.15 11L9 10L8 7.85L7 10L4.85 11L7 12L8 14.15ZM8 11V11V11V11V11V11V11V11V11Z" fill="#7D2B4E" />
              </svg>
            </span>
            <p className="text-xs font-semibold text-slate-700">IA & Revisão</p>
          </div>
          <p className="mt-4 text-[30px] font-bold leading-none tracking-tight text-slate-900">
            {metricas.emRevisao}
          </p>
          <p className="mt-2 text-[11px] text-slate-500">
            {metricas.reclamacoes} reclamações sinalizadas
          </p>
        </article>
      </div>

      {/* Grade responsiva (abaixo de wide) e layout amplo (wide+) */}
      <div className="grid gap-5 lg:grid-cols-12 wide:grid-cols-48">
        <section
          id="dashboard-volume"
          className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_24px_-16px_rgba(20,48,91,0.15)] lg:col-span-8 wide:order-1 wide:col-span-22"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Volume de atendimentos</h2>
              <p className="text-[11px] text-slate-400">Últimos {periodoDias} dias</p>
            </div>
            <div className="inline-flex rounded-xl border border-slate-200/80 bg-slate-50/70 p-0.5 text-[11px] font-semibold">
              {[7, 30, 90].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setPeriodoDias(d)}
                  className={`rounded-lg px-3 py-1 transition-colors ${periodoDias === d
                    ? 'bg-[#FDF5E6] text-[#14305B] ring-1 ring-[#E6B33D]/60 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                    }`}
                >
                  {d} dias
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid flex-1 gap-6 md:grid-cols-12 md:items-center">
            <div className="md:col-span-8">
              <GraficoVolumeSVG serie={metricas.serieVolume} />
            </div>
            <div className="space-y-4 border-t border-slate-100 pt-4 md:col-span-4 md:border-t-0 md:border-l md:pt-0 md:pl-6">
              <div>
                <p className="text-[11px] text-slate-500">Total</p>
                <p className="text-2xl font-bold text-slate-900">{metricas.total}</p>
                <p className="text-[11px] font-semibold text-emerald-700">
                  {usuario?.perfil}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Pela IA</p>
                <p className="text-2xl font-bold text-slate-900">{metricas.classificados}</p>
                <p className="text-[11px] text-slate-400">{metricas.pctClassificados}%</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Humano</p>
                <p className="text-2xl font-bold text-slate-900">{metricas.emRevisao}</p>
                <p className="text-[11px] text-rose-700">{metricas.pctRevisao}%</p>
              </div>
            </div>
          </div>
        </section>

        <section
          id="dashboard-categorias"
          className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_24px_-16px_rgba(20,48,91,0.15)] lg:col-span-4 wide:order-2 wide:col-span-13"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">Distribuição por categoria</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="m3 17 6-6 4 4 8-8" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M17 7h4v4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Tempo real
            </span>
          </div>

          <div className="mt-4 flex flex-1 flex-col justify-center space-y-3.5">
            {metricas.categorias.map((cat) => (
              <div key={cat.key} className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: cat.cor }}
                >
                  <IconeCategoria tipo={cat.icone} className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <span className="block truncate text-xs font-semibold text-slate-800">
                    {cat.rotulo}
                  </span>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${cat.barra}%`, backgroundColor: cat.cor }}
                    />
                  </div>
                </div>
                <div className="w-12 shrink-0 text-right leading-tight">
                  <p className="text-xs font-bold text-slate-900">{cat.quantidade}</p>
                  <p className="text-[10px] text-slate-400">{cat.pct}%</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          id="dashboard-recentes"
          className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_24px_-16px_rgba(20,48,91,0.15)] lg:col-span-5 wide:order-4 wide:col-span-16"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Atendimentos recentes</h2>
            <button
              type="button"
              onClick={() => onNavegar('/atendimentos')}
              className="text-xs font-semibold text-[#2557A7] hover:underline"
            >
              Ver todos
            </button>
          </div>

          {metricas.recentesOrdenados.length === 0 ? (
            <p className="mt-auto pt-6 text-sm text-slate-500">Nenhum atendimento registrado ainda.</p>
          ) : (
            <ul className="mt-auto divide-y divide-slate-100 pt-3">
              {metricas.recentesOrdenados.slice(0, 4).map((item) => {
                const cfg =
                  CATEGORIAS_CONFIG.find((c) => c.key === item.categoria) ||
                  CATEGORIAS_CONFIG[CATEGORIAS_CONFIG.length - 1];
                return (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: cfg.cor }}
                      >
                        <IconeCategoria tipo={cfg.icone} className="h-4.5 w-4.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {item.assunto || item.protocolo}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {rotuloCategoria(item.categoria)}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-400">
                      {formatarTempoEspera(item.criado_em)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section
          id="dashboard-setores"
          className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_24px_-16px_rgba(20,48,91,0.15)] lg:col-span-7 wide:order-3 wide:col-span-13"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Distribuição por setor</h2>
            <button
              type="button"
              onClick={() => onNavegar('/atendimentos')}
              className="text-xs font-semibold text-[#2557A7] hover:underline"
            >
              Ver tudo
            </button>
          </div>

          <div className="mt-4 flex flex-1 flex-col items-center gap-6 sm:flex-row sm:justify-around wide:flex-col wide:justify-between wide:gap-4">
            <GraficoDonutSetores
              segmentos={metricas.segmentosSetor}
              total={itens.length}
            />

            <div className="w-full max-w-xs space-y-3 wide:grid wide:max-w-none wide:grid-cols-2 wide:gap-x-4 wide:gap-y-2 wide:space-y-0">
              {metricas.segmentosSetor.length === 0 ? (
                <p className="text-xs text-slate-500 wide:col-span-2">Sem setores distribuídos ainda.</p>
              ) : (
                metricas.segmentosSetor.map((seg) => (
                  <div key={seg.codigo} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex min-w-0 items-center gap-2 text-slate-700">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: seg.cor }}
                      />
                      <span className="truncate">{seg.codigo}</span>
                    </span>
                    <span className="shrink-0 font-bold text-slate-900">{seg.pct}%</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        <section
          id="dashboard-tabela"
          className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_24px_-16px_rgba(20,48,91,0.15)] lg:col-span-12 wide:order-5 wide:col-span-32"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900">Últimos atendimentos</h2>
            <div className="flex items-center gap-3">
              <button
                id="dashboard-btn-atualizar"
                type="button"
                onClick={carregarDados}
                className="text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                Atualizar
              </button>
              <button
                id="dashboard-ir-atendimentos"
                type="button"
                onClick={() => onNavegar('/atendimentos')}
                className="text-xs font-semibold text-[#2557A7] hover:underline"
              >
                Ver todos
              </button>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-medium text-slate-400">
                  <th className="pb-2.5">Cliente</th>
                  <th className="pb-2.5">Categoria</th>
                  <th className="pb-2.5">Prioridade</th>
                  <th className="pb-2.5">Status</th>
                  <th className="pb-2.5 text-right">Horário</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tabelaFiltrada.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-xs text-slate-500">
                      Nenhum atendimento encontrado para o filtro informado.
                    </td>
                  </tr>
                ) : (
                  tabelaFiltrada.map((item) => {
                    const st = ESTILOS_STATUS_TABELA[item.status] || ESTILOS_STATUS_TABELA.RECEBIDO;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/60">
                        <td className="py-3">
                          <div className="flex items-center gap-3">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B2B61] text-[10px] font-bold text-[#F5B027]">
                              {obterIniciais(item.nome)}
                            </span>
                            <div>
                              <p className="font-semibold text-slate-900">
                                {item.nome || 'Cliente'}
                              </p>
                              <p className="font-mono text-[10px] text-slate-400">
                                {item.protocolo}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 text-slate-600">
                          {rotuloCategoria(item.categoria)}
                        </td>
                        <td className="py-3">
                          <PrioridadeBadge prioridade={item.prioridade} />
                        </td>
                        <td className="py-3">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st.pill}`}>
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: st.dot }}
                            />
                            {st.rotulo}
                          </span>
                        </td>
                        <td className="py-3 text-right text-slate-500">
                          {formatarHora(item.criado_em)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </section>
  );
}
