import { useEffect, useState } from 'react';
import { AlertaErro, Carregando } from '../components/EstadoLista.jsx';
import {
  atualizarConfiguracoesAdmin,
  atualizarDepartamentoAdmin,
  atualizarSetorAdmin,
  atualizarUsuarioAdmin,
  criarDepartamentoAdmin,
  criarSetorAdmin,
  criarUsuarioAdmin,
  listarDepartamentosAdmin,
  listarSetoresAdmin,
  listarUsuariosAdmin,
  obterConfiguracoesAdmin,
} from '../services/admin.service.js';

const ABAS = [
  { id: 'usuarios', rotulo: 'Usuários' },
  { id: 'setores', rotulo: 'Setores' },
  { id: 'departamentos', rotulo: 'Departamentos' },
  { id: 'configuracoes', rotulo: 'Configurações' },
];

const PERFIS = [
  { valor: 'administrador', rotulo: 'Administrador' },
  { valor: 'gestor', rotulo: 'Gestor' },
  { valor: 'revisor', rotulo: 'Revisor' },
  { valor: 'atendente', rotulo: 'Atendente' },
];

export default function AdminPage({ refreshKey = 0 }) {
  const [aba, setAba] = useState('usuarios');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [salvando, setSalvando] = useState(false);

  const [departamentos, setDepartamentos] = useState([]);
  const [setores, setSetores] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [tempoAlerta, setTempoAlerta] = useState('30');

  const [novoDepNome, setNovoDepNome] = useState('');
  const [novoSetorDepId, setNovoSetorDepId] = useState('');
  const [novoSetorCodigo, setNovoSetorCodigo] = useState('');
  const [novoSetorDescricao, setNovoSetorDescricao] = useState('');

  const [novoUserNome, setNovoUserNome] = useState('');
  const [novoUserEmail, setNovoUserEmail] = useState('');
  const [novoUserSenha, setNovoUserSenha] = useState('');
  const [novoUserPerfil, setNovoUserPerfil] = useState('atendente');
  const [novoUserDepId, setNovoUserDepId] = useState('');

  async function carregarTudo() {
    setCarregando(true);
    setErro('');
    try {
      const [depRes, setRes, usrRes, cfgRes] = await Promise.all([
        listarDepartamentosAdmin(),
        listarSetoresAdmin(),
        listarUsuariosAdmin(),
        obterConfiguracoesAdmin(),
      ]);
      const deps = depRes.itens || [];
      setDepartamentos(deps);
      setSetores(setRes.itens || []);
      setUsuarios(usrRes.itens || []);
      setTempoAlerta(String(cfgRes.tempo_alerta_fila_minutos ?? 30));

      if (deps.length > 0) {
        setNovoSetorDepId((prev) => prev || deps[0].id);
        setNovoUserDepId((prev) => prev || deps[0].id);
      }
    } catch (err) {
      setErro(err.mensagem || 'Não foi possível carregar os dados administrativos.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarTudo();
  }, [refreshKey]);

  async function executar(fn, mensagemOk) {
    setSalvando(true);
    setErro('');
    setSucesso('');
    try {
      await fn();
      await carregarTudo();
      if (mensagemOk) setSucesso(mensagemOk);
    } catch (err) {
      setErro(err.mensagem || 'Não foi possível concluir a operação.');
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return <Carregando mensagem="Carregando administração..." />;
  }

  const inputClass =
    'rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#14305B] focus:outline-none focus:ring-2 focus:ring-[#14305B]/15';

  return (
    <div id="admin-page" className="space-y-5">
      <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-2xs">
        {ABAS.map((item) => (
          <button
            id={`admin-tab-${item.id}`}
            key={item.id}
            type="button"
            onClick={() => {
              setAba(item.id);
              setErro('');
              setSucesso('');
            }}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              aba === item.id
                ? 'bg-[#0B2B61] text-white'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {item.rotulo}
          </button>
        ))}
      </div>

      {erro && <AlertaErro mensagem={erro} />}
      {sucesso && (
        <div
          id="admin-sucesso"
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
        >
          {sucesso}
        </div>
      )}

      {aba === 'usuarios' && (
        <section
          id="admin-usuarios-section"
          className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_24px_-16px_rgba(20,48,91,0.15)]"
        >
          <h2 className="text-sm font-bold text-slate-900">Novo usuário</h2>
          <form
            id="admin-form-usuario"
            onSubmit={(e) => {
              e.preventDefault();
              executar(async () => {
                await criarUsuarioAdmin({
                  nome: novoUserNome.trim(),
                  email: novoUserEmail.trim(),
                  senha: novoUserSenha,
                  perfil: novoUserPerfil,
                  departamento_id:
                    novoUserPerfil === 'atendente' ? novoUserDepId : null,
                });
                setNovoUserNome('');
                setNovoUserEmail('');
                setNovoUserSenha('');
              }, 'Usuário criado com sucesso.');
            }}
            className="grid gap-3 md:grid-cols-6"
          >
            <input
              id="admin-user-nome"
              type="text"
              required
              placeholder="Nome completo"
              value={novoUserNome}
              onChange={(e) => setNovoUserNome(e.target.value)}
              className={inputClass}
            />
            <input
              id="admin-user-email"
              type="email"
              required
              placeholder="email@classify.local"
              value={novoUserEmail}
              onChange={(e) => setNovoUserEmail(e.target.value)}
              className={inputClass}
            />
            <input
              id="admin-user-senha"
              type="password"
              required
              minLength={8}
              placeholder="Senha (mín. 8 caracteres)"
              value={novoUserSenha}
              onChange={(e) => setNovoUserSenha(e.target.value)}
              className={inputClass}
            />
            <select
              id="admin-user-perfil"
              value={novoUserPerfil}
              onChange={(e) => setNovoUserPerfil(e.target.value)}
              className={inputClass}
            >
              {PERFIS.map((p) => (
                <option key={p.valor} value={p.valor}>
                  {p.rotulo}
                </option>
              ))}
            </select>
            <select
              id="admin-user-dep"
              value={novoUserDepId}
              disabled={novoUserPerfil !== 'atendente'}
              onChange={(e) => setNovoUserDepId(e.target.value)}
              className={`${inputClass} disabled:opacity-50`}
            >
              {departamentos.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nome}
                </option>
              ))}
            </select>
            <button
              id="admin-user-submit"
              type="submit"
              disabled={salvando}
              className="rounded-xl bg-[#0B2B61] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14305B] disabled:opacity-50"
            >
              Adicionar
            </button>
          </form>

          <div className="overflow-x-auto border-t border-slate-100 pt-4">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] font-semibold uppercase text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Nome</th>
                  <th className="py-2 pr-3">E-mail</th>
                  <th className="py-2 pr-3">Perfil</th>
                  <th className="py-2 pr-3">Departamento</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usuarios.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">{u.nome}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{u.email}</td>
                    <td className="py-2.5 pr-3 capitalize text-slate-700">{u.perfil}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{u.departamento_nome || '—'}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          u.ativo ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {u.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        disabled={salvando}
                        onClick={() =>
                          executar(
                            () => atualizarUsuarioAdmin(u.id, { ativo: !u.ativo }),
                            `Usuário ${u.ativo ? 'desativado' : 'ativado'}.`
                          )
                        }
                        className="font-semibold text-[#2557A7] hover:underline disabled:opacity-50"
                      >
                        {u.ativo ? 'Desativar' : 'Ativar'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {aba === 'setores' && (
        <section
          id="admin-setores-section"
          className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_24px_-16px_rgba(20,48,91,0.15)]"
        >
          <h2 className="text-sm font-bold text-slate-900">Novo setor</h2>
          <form
            id="admin-form-setor"
            onSubmit={(e) => {
              e.preventDefault();
              executar(async () => {
                await criarSetorAdmin({
                  departamento_id: novoSetorDepId,
                  codigo: novoSetorCodigo.trim(),
                  descricao: novoSetorDescricao.trim(),
                });
                setNovoSetorCodigo('');
                setNovoSetorDescricao('');
              }, 'Setor criado com sucesso.');
            }}
            className="grid gap-3 md:grid-cols-4"
          >
            <select
              id="admin-setor-dep"
              value={novoSetorDepId}
              onChange={(e) => setNovoSetorDepId(e.target.value)}
              className={inputClass}
            >
              {departamentos.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nome}
                </option>
              ))}
            </select>
            <input
              id="admin-setor-codigo"
              type="text"
              required
              placeholder="codigo_do_setor"
              value={novoSetorCodigo}
              onChange={(e) => setNovoSetorCodigo(e.target.value)}
              className={inputClass}
            />
            <input
              id="admin-setor-descricao"
              type="text"
              required
              placeholder="Descrição para a IA"
              value={novoSetorDescricao}
              onChange={(e) => setNovoSetorDescricao(e.target.value)}
              className={inputClass}
            />
            <button
              id="admin-setor-submit"
              type="submit"
              disabled={salvando}
              className="rounded-xl bg-[#0B2B61] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14305B] disabled:opacity-50"
            >
              Adicionar
            </button>
          </form>

          <div className="overflow-x-auto border-t border-slate-100 pt-4">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] font-semibold uppercase text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Código</th>
                  <th className="py-2 pr-3">Departamento</th>
                  <th className="py-2 pr-3">Descrição</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {setores.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">{s.codigo}</td>
                    <td className="py-2.5 pr-3 text-slate-700">{s.departamento_nome || '—'}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{s.descricao}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          s.ativo ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {s.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        disabled={salvando}
                        onClick={() =>
                          executar(
                            () => atualizarSetorAdmin(s.id, { ativo: !s.ativo }),
                            `Setor ${s.ativo ? 'desativado' : 'ativado'}.`
                          )
                        }
                        className="font-semibold text-[#2557A7] hover:underline disabled:opacity-50"
                      >
                        {s.ativo ? 'Desativar' : 'Ativar'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {aba === 'departamentos' && (
        <section
          id="admin-departamentos-section"
          className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_24px_-16px_rgba(20,48,91,0.15)]"
        >
          <h2 className="text-sm font-bold text-slate-900">Novo departamento</h2>
          <form
            id="admin-form-departamento"
            onSubmit={(e) => {
              e.preventDefault();
              executar(async () => {
                await criarDepartamentoAdmin({ nome: novoDepNome.trim() });
                setNovoDepNome('');
              }, 'Departamento criado com sucesso.');
            }}
            className="flex flex-wrap gap-3"
          >
            <input
              id="admin-dep-nome"
              type="text"
              required
              placeholder="Nome do departamento"
              value={novoDepNome}
              onChange={(e) => setNovoDepNome(e.target.value)}
              className={`${inputClass} min-w-[240px] flex-1`}
            />
            <button
              id="admin-dep-submit"
              type="submit"
              disabled={salvando}
              className="rounded-xl bg-[#0B2B61] px-5 py-2 text-xs font-semibold text-white hover:bg-[#14305B] disabled:opacity-50"
            >
              Adicionar
            </button>
          </form>

          <div className="overflow-x-auto border-t border-slate-100 pt-4">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] font-semibold uppercase text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Nome</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {departamentos.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">{d.nome}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          d.ativo ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {d.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        disabled={salvando}
                        onClick={() =>
                          executar(
                            () => atualizarDepartamentoAdmin(d.id, { ativo: !d.ativo }),
                            `Departamento ${d.ativo ? 'desativado' : 'ativado'}.`
                          )
                        }
                        className="font-semibold text-[#2557A7] hover:underline disabled:opacity-50"
                      >
                        {d.ativo ? 'Desativar' : 'Ativar'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {aba === 'configuracoes' && (
        <section
          id="admin-configuracoes-section"
          className="max-w-lg space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_24px_-16px_rgba(20,48,91,0.15)]"
        >
          <h2 className="text-sm font-bold text-slate-900">Parâmetros operacionais</h2>
          <form
            id="admin-form-configuracoes"
            onSubmit={(e) => {
              e.preventDefault();
              executar(
                () =>
                  atualizarConfiguracoesAdmin({
                    tempo_alerta_fila_minutos: Number(tempoAlerta),
                  }),
                'Configurações atualizadas com sucesso.'
              );
            }}
            className="space-y-4"
          >
            <div>
              <label
                htmlFor="admin-tempo-alerta"
                className="block text-xs font-semibold text-slate-700"
              >
                Tempo de alerta da fila (minutos)
              </label>
              <input
                id="admin-tempo-alerta"
                type="number"
                min={1}
                max={10080}
                required
                value={tempoAlerta}
                onChange={(e) => setTempoAlerta(e.target.value)}
                className={`${inputClass} mt-1.5 w-full`}
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Atendimentos abertos acima deste tempo serão contabilizados em alerta nas métricas.
              </p>
            </div>
            <button
              id="admin-config-submit"
              type="submit"
              disabled={salvando}
              className="rounded-xl bg-[#0B2B61] px-5 py-2 text-xs font-semibold text-white hover:bg-[#14305B] disabled:opacity-50"
            >
              Salvar configurações
            </button>
          </form>
        </section>
      )}
    </div>
  );
}

