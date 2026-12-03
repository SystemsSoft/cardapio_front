import { ArrowLeft, LocateFixed, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Abas, Aviso, Botao, BotaoIcone, Carregando, Entrada, Janela, useAvisos } from '../../components/ui';
import { apiCliente, mensagemDe, sessaoCliente } from '../../lib/api';
import { telefone } from '../../lib/formato';
import { enderecoDaPosicao, obterPosicao } from '../../lib/geo';
import { aplicarMarca } from '../../lib/marca';
import type { ContaCliente, EnderecoSalvo } from '../../lib/tipos';
import { caminhos } from '../../lib/vitrine';
import { LinkPrivacidade } from './LinkPrivacidade';


const Mapa = lazy(() => import('../../components/Mapa'));

/** Conta do cliente no Meu Cardápio: entrar/criar, endereços salvos, sair e excluir. */
export default function Conta() {
  const [logado, setLogado] = useState(() => !!sessaoCliente.ler());
  useEffect(() => {
    aplicarMarca(null);
    document.title = 'Minha conta · Meu Cardápio';
  }, []);
  return (
    <div className="mx-auto min-h-dvh max-w-2xl px-4 pb-16">
      <header className="flex items-center gap-3 py-4">
        <Link to={caminhos.inicio} className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-cartao" aria-label="Voltar aos restaurantes">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-lg font-extrabold">Minha conta</h1>
      </header>
      {logado ? <Dados aoSair={() => setLogado(false)} /> : <Acesso aoEntrar={() => setLogado(true)} />}
    </div>
  );
}

function Acesso({ aoEntrar }: { aoEntrar: () => void }) {
  const [modo, setModo] = useState<'entrar' | 'cadastro'>('entrar');
  const [nome, setNome] = useState('');
  const [fone, setFone] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      const r = await apiCliente.post<{ token: string }>(`/conta/${modo}`, { nome, telefone: fone, senha });
      sessaoCliente.salvar(r.token);
      aoEntrar();
    } catch (e) {
      setErro(mensagemDe(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="cartao p-5">
      <Abas<'entrar' | 'cadastro'>
        className="mb-4"
        atual={modo}
        aoMudar={(m) => {
          setModo(m);
          setErro('');
        }}
        abas={[
          { valor: 'entrar', rotulo: 'Entrar' },
          { valor: 'cadastro', rotulo: 'Criar conta' },
        ]}
      />
      <form onSubmit={enviar} className="space-y-3">
        {modo === 'cadastro' && (
          <label className="block"><span className="rotulo">Seu nome</span><Entrada value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} autoComplete="name" required /></label>
        )}
        <label className="block"><span className="rotulo">Celular com DDD</span><Entrada value={fone} onChange={(e) => setFone(telefone(e.target.value))} inputMode="tel" autoComplete="tel" placeholder="(21) 99999-0000" required /></label>
        <label className="block"><span className="rotulo">Senha{modo === 'cadastro' && ' (mínimo 6)'}</span><Entrada type="password" value={senha} onChange={(e) => setSenha(e.target.value)} maxLength={100} autoComplete={modo === 'cadastro' ? 'new-password' : 'current-password'} required /></label>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <Botao type="submit" tamanho="g" largo carregando={enviando}>
          {modo === 'entrar' ? 'Entrar' : 'Criar conta'}
        </Botao>
      </form>
      <p className="mt-3 text-center text-xs text-stone-500">A conta é opcional: serve para guardar endereços e ver seus pedidos em qualquer aparelho.</p>
      <div className="mt-2">
        <LinkPrivacidade antes="Antes de criar a conta, leia o" />
      </div>
    </div>
  );
}

function Dados({ aoSair }: { aoSair: () => void }) {
  const { avisar, confirmar } = useAvisos();
  const [conta, setConta] = useState<ContaCliente | null>(null);
  const [erro, setErro] = useState('');
  const [editando, setEditando] = useState<EnderecoSalvo | 'novo' | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const carregar = useCallback(() => {
    apiCliente
      .get<ContaCliente>('/conta')
      .then(setConta)
      .catch((e) => (sessaoCliente.ler() ? setErro(mensagemDe(e)) : aoSair()));
  }, [aoSair]);
  useEffect(carregar, []); // eslint-disable-line react-hooks/exhaustive-deps

  const sair = async () => {
    await apiCliente.post('/conta/sair').catch(() => {});
    sessaoCliente.limpar();
    aoSair();
  };
  const excluirEndereco = async (e: EnderecoSalvo) => {
    if (!(await confirmar({ titulo: 'Excluir este endereço?', texto: e.endereco, confirmar: 'Excluir', perigo: true }))) return;
    try {
      const enderecos = await apiCliente.del<EnderecoSalvo[]>(`/conta/enderecos/${e.id}`);
      setConta((c) => c && { ...c, enderecos });
    } catch (er) {
      avisar(mensagemDe(er), 'erro');
    }
  };

  if (erro) return <Aviso tipo="erro">{erro}</Aviso>;
  if (!conta) return <Carregando />;
  return (
    <div className="space-y-4">
      <section className="cartao flex items-center gap-3 p-4">
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{conta.cliente.nome}</p>
          <p className="text-sm text-stone-500">{telefone(conta.cliente.telefone)}</p>
        </div>
        <Botao variante="secundario" tamanho="p" onClick={sair}>Sair</Botao>
      </section>

      <section className="cartao p-4">
        <h2 className="mb-2 font-bold">Endereços</h2>
        {!conta.enderecos.length && <p className="text-sm text-stone-500">Nenhum endereço salvo ainda.</p>}
        <ul className="divide-y divide-stone-100">
          {conta.enderecos.map((e) => (
            <li key={e.id} className="flex items-center gap-2 py-2">
              <MapPin className="h-4 w-4 shrink-0 text-stone-400" />
              <div className="min-w-0 flex-1 text-sm">
                {e.apelido && <p className="font-semibold">{e.apelido}</p>}
                <p className="truncate text-stone-600">{[e.endereco, e.complemento, e.bairro].filter(Boolean).join(' · ')}</p>
              </div>
              <BotaoIcone rotulo="Editar endereço" onClick={() => setEditando(e)}><Pencil className="h-4 w-4" /></BotaoIcone>
              <BotaoIcone rotulo="Excluir endereço" onClick={() => excluirEndereco(e)}><Trash2 className="h-4 w-4" /></BotaoIcone>
            </li>
          ))}
        </ul>
        <Botao variante="secundario" largo className="mt-3" icone={<Plus className="h-4 w-4" />} onClick={() => setEditando('novo')}>
          Adicionar endereço
        </Botao>
      </section>

      <button type="button" onClick={() => setExcluindo(true)} className="mx-auto block text-sm font-semibold text-red-700 underline">
        Excluir minha conta
      </button>
      <LinkPrivacidade antes="Seus dados:" />

      {editando && (
        <JanelaEndereco
          endereco={editando === 'novo' ? null : editando}
          aoFechar={() => setEditando(null)}
          aoSalvar={(enderecos) => {
            setConta({ ...conta, enderecos });
            setEditando(null);
          }}
        />
      )}
      {excluindo && <JanelaExcluir aoFechar={() => setExcluindo(false)} aoExcluir={() => { sessaoCliente.limpar(); aoSair(); }} />}
    </div>
  );
}

function JanelaEndereco({ endereco, aoFechar, aoSalvar }: { endereco: EnderecoSalvo | null; aoFechar: () => void; aoSalvar: (l: EnderecoSalvo[]) => void }) {
  const { avisar } = useAvisos();
  const [d, setD] = useState(() => endereco ?? { apelido: '', endereco: '', complemento: '', bairro: '', referencia: '', latitude: null as number | null, longitude: null as number | null });
  const [localizando, setLocalizando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const mudar = (campo: 'apelido' | 'endereco' | 'complemento' | 'bairro' | 'referencia', v: string) => setD((x) => ({ ...x, [campo]: v }));

  const localizar = async () => {
    setLocalizando(true);
    try {
      const p = await obterPosicao();
      setD((x) => ({ ...x, latitude: p.latitude, longitude: p.longitude }));
      const a = await enderecoDaPosicao(p.latitude, p.longitude);
      if (a?.rua) setD((x) => ({ ...x, endereco: `${a.rua}, ${a.numero}`, bairro: a.bairro || x.bairro }));
    } catch (e) {
      avisar(mensagemDe(e), 'erro');
    } finally {
      setLocalizando(false);
    }
  };
  const salvar = async () => {
    setSalvando(true);
    try {
      aoSalvar(endereco ? await apiCliente.put<EnderecoSalvo[]>(`/conta/enderecos/${endereco.id}`, d) : await apiCliente.post<EnderecoSalvo[]>('/conta/enderecos', d));
    } catch (e) {
      avisar(mensagemDe(e), 'erro');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Janela aberta aoFechar={aoFechar} titulo={endereco ? 'Editar endereço' : 'Novo endereço'} cheiaNoCelular rodape={<Botao tamanho="g" largo carregando={salvando} onClick={salvar}>Salvar endereço</Botao>}>
      <div className="space-y-3">
        <Botao variante="secundario" largo carregando={localizando} icone={<LocateFixed className="h-4 w-4" />} onClick={localizar}>
          Usar minha localização
        </Botao>
        {d.latitude != null && d.longitude != null && (
          <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-stone-200" />}>
            <Mapa latitude={d.latitude} longitude={d.longitude} editavel className="h-48" aoMudar={(latitude, longitude) => setD((x) => ({ ...x, latitude, longitude }))} />
          </Suspense>
        )}
        <label className="block"><span className="rotulo">Nome do endereço (opcional)</span><Entrada value={d.apelido} onChange={(e) => mudar('apelido', e.target.value)} maxLength={30} placeholder="Casa, trabalho…" /></label>
        <label className="block"><span className="rotulo">Endereço (rua e número)</span><Entrada value={d.endereco} onChange={(e) => mudar('endereco', e.target.value)} maxLength={120} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="rotulo">Complemento</span><Entrada value={d.complemento} onChange={(e) => mudar('complemento', e.target.value)} maxLength={60} /></label>
          <label className="block"><span className="rotulo">Bairro</span><Entrada value={d.bairro} onChange={(e) => mudar('bairro', e.target.value)} maxLength={60} /></label>
        </div>
        <label className="block"><span className="rotulo">Ponto de referência</span><Entrada value={d.referencia} onChange={(e) => mudar('referencia', e.target.value)} maxLength={120} /></label>
      </div>
    </Janela>
  );
}

function JanelaExcluir({ aoFechar, aoExcluir }: { aoFechar: () => void; aoExcluir: () => void }) {
  const { avisar } = useAvisos();
  const [senha, setSenha] = useState('');
  const [enviando, setEnviando] = useState(false);
  const excluir = async () => {
    setEnviando(true);
    try {
      await apiCliente.post('/conta/excluir', { senha });
      avisar('Conta excluída.');
      aoExcluir();
    } catch (e) {
      avisar(mensagemDe(e), 'erro');
    } finally {
      setEnviando(false);
    }
  };
  return (
    <Janela aberta aoFechar={aoFechar} titulo="Excluir conta" rodape={<Botao largo carregando={enviando} onClick={excluir}>Excluir minha conta</Botao>}>
      <p className="mb-3 text-sm text-stone-600">Apaga a conta e os endereços salvos. Os pedidos já feitos continuam no histórico do restaurante. Não dá para desfazer.</p>
      <label className="block"><span className="rotulo">Confirme a sua senha</span><Entrada type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" /></label>
    </Janela>
  );
}
