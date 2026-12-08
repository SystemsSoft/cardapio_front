import { ArrowLeft, Bike, Download, LocateFixed, MapPin, ReceiptText, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Aviso, Botao, BotaoIcone, Carregando, Entrada, Vazio, cx } from '../../components/ui';
import { api, apiCliente, mensagemDe, sessaoCliente } from '../../lib/api';
import { reais, tempoDesde } from '../../lib/formato';
import { km, obterPosicao, type Posicao } from '../../lib/geo';
import { aplicarMarca } from '../../lib/marca';
import type { Entrega, RestauranteVitrine, StatusEntrega } from '../../lib/tipos';
import {
  appInstalado,
  caminhos,
  conviteInstalar,
  dispensarInstalar,
  ehIOS,
  instalarDispensado,
  noSubdominio,
  pedidosGuardados,
  type PedidoGuardado,
} from '../../lib/vitrine';
import { calcularTaxa, textoTaxa } from '../entrega/Entrega';
import { ComoInstalarIOS } from './ComoInstalar';
import { Nota } from './Estrelas';
import { LinkPrivacidade } from './LinkPrivacidade';

const CHAVE_POSICAO = 'meucardapio:posicao';
const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function posicaoGuardada(): Posicao | null {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE_POSICAO) || 'null') as Posicao | null;
  } catch {
    return null;
  }
}

/** Tela inicial do Meu Cardápio: restaurantes participantes, busca, tipo de cozinha e "perto de mim". */
export default function Vitrine() {
  const [lista, setLista] = useState<RestauranteVitrine[] | null>(null);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState('');
  const [posicao, setPosicao] = useState(posicaoGuardada);
  const [localizando, setLocalizando] = useState(false);
  const [avisoLocal, setAvisoLocal] = useState('');

  useEffect(() => {
    aplicarMarca(null); // volta à cor padrão depois de visitar um restaurante
    document.title = 'Meu Cardápio';
    const carregar = () =>
      api
        .get<{ restaurantes: RestauranteVitrine[] }>('/vitrine')
        .then((r) => {
          setLista(r.restaurantes);
          setErro('');
        })
        .catch((e) => setErro(mensagemDe(e)));
    carregar();
    const t = setInterval(carregar, 60000); // aberto/fechado muda com o relógio
    return () => clearInterval(t);
  }, []);

  const pertoDeMim = async () => {
    setAvisoLocal('');
    setLocalizando(true);
    try {
      const p = await obterPosicao();
      setPosicao(p);
      try {
        sessionStorage.setItem(CHAVE_POSICAO, JSON.stringify(p));
      } catch {
        /* sem armazenamento: vale só nesta tela */
      }
    } catch (e) {
      setAvisoLocal(mensagemDe(e));
    } finally {
      setLocalizando(false);
    }
  };

  const tipos = [...new Set((lista ?? []).map((r) => r.tipoCozinha))].sort((a, b) => a.localeCompare(b));
  const termo = semAcento(busca.trim());
  const visiveis = (lista ?? [])
    .filter((r) => (!tipo || r.tipoCozinha === tipo) && (!termo || semAcento(`${r.nome} ${r.tipoCozinha}`).includes(termo)))
    .map((r) => ({ r, taxa: calcularTaxa(r, posicao?.latitude, posicao?.longitude) }))
    // abertos primeiro, depois os que entregam no endereço, depois os mais perto
    .sort((a, b) => Number(b.r.aberto) - Number(a.r.aberto) || (posicao ? Number(a.taxa.fora) - Number(b.taxa.fora) || (a.taxa.distancia ?? Infinity) - (b.taxa.distancia ?? Infinity) : 0));

  return (
    <div className="mx-auto min-h-dvh max-w-2xl px-4 pb-16">
      <header className="flex items-center gap-3 py-4">
        <img src="/favicon.svg?v=3" alt="" className="h-10 w-10 rounded-xl" />
        <h1 className="flex-1 whitespace-nowrap text-lg font-extrabold tracking-tight">Meu Cardápio</h1>
        <Link to={caminhos.pedidos} className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-sm font-semibold shadow-cartao">
          <ReceiptText className="h-4 w-4" /> Pedidos
        </Link>
      </header>

      <Instalar />

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
        <Entrada aria-label="Buscar restaurante" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar restaurante ou comida" className="pl-9" />
      </div>

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <Ficha ativa={!!posicao} onClick={pertoDeMim}>
          <LocateFixed className="h-4 w-4" /> {localizando ? 'Localizando…' : 'Perto de mim'}
        </Ficha>
        {tipos.map((t) => (
          <Ficha key={t} ativa={tipo === t} onClick={() => setTipo(tipo === t ? '' : t)}>
            {t}
          </Ficha>
        ))}
      </div>
      {avisoLocal && <p className="mt-2 text-sm text-red-700">{avisoLocal}</p>}

      <main className="mt-4 space-y-3">
        {erro && !lista ? (
          <Aviso tipo="erro">{erro}</Aviso>
        ) : !lista ? (
          <Carregando />
        ) : !visiveis.length ? (
          <Vazio icone={<Bike />} titulo={lista.length ? 'Nada encontrado' : 'Ainda não há restaurantes'}>
            {lista.length ? 'Tente outro nome ou tipo de cozinha.' : 'Volte em breve: os restaurantes estão chegando.'}
          </Vazio>
        ) : (
          visiveis.map(({ r, taxa }) => (
            <Link key={r.id} to={caminhos.restaurante(r.id)} className={cx('cartao block overflow-hidden transition active:scale-[.99]', !r.aberto && 'opacity-70')}>
              {r.marca.capa && <img src={r.marca.capa} alt="" loading="lazy" className="h-28 w-full object-cover" />}
              <div className="flex gap-3 p-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-white">
                  {r.marca.logo ? (
                    <img src={r.marca.logo} alt="" loading="lazy" className="h-full w-full object-contain" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-marca-clara text-2xl font-extrabold text-marca">{r.nome.slice(0, 1).toUpperCase()}</div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{r.nome}</p>
                  <p className="truncate text-sm text-stone-500">
                    <Nota avaliacao={r.avaliacao} />
                    {r.tipoCozinha}
                    {taxa.distancia != null && ` · ${km(taxa.distancia)}`}
                  </p>
                  <p className={cx('truncate text-sm font-semibold', r.aberto ? 'text-emerald-700' : 'text-red-700')}>{r.texto}</p>
                  <p className={cx('truncate text-sm', taxa.fora ? 'font-semibold text-amber-700' : 'text-stone-600')}>
                    {taxa.fora ? 'Não entrega onde você está' : posicao && taxa.taxa != null ? (taxa.taxa ? `Entrega ${reais(taxa.taxa)}` : 'Entrega grátis') : textoTaxa(r)}
                  </p>
                </div>
              </div>
            </Link>
          ))
        )}
      </main>

      <footer className="mt-8">
        <LinkPrivacidade antes="Como cuidamos dos seus dados:" />
      </footer>
    </div>
  );
}

function Ficha({ ativa, onClick, children }: { ativa: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={ativa}
      onClick={onClick}
      className={cx('flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition', ativa ? 'border-marca bg-marca text-white' : 'border-stone-200 bg-white text-stone-700')}
    >
      {children}
    </button>
  );
}

/** Convite para instalar: botão no Android/computador; no iPhone/iPad, o passo a passo do Safari. */
function Instalar() {
  const [convite, setConvite] = useState(conviteInstalar);
  const [passos, setPassos] = useState(false);
  const [dispensado, setDispensado] = useState(instalarDispensado);
  useEffect(() => {
    const avisar = () => setConvite(conviteInstalar());
    window.addEventListener('meucardapio:instalavel', avisar);
    return () => window.removeEventListener('meucardapio:instalavel', avisar);
  }, []);
  if (!noSubdominio || appInstalado() || dispensado || (!convite && !ehIOS)) return null;
  return (
    <div className="cartao mb-3 flex items-center gap-3 p-3 text-sm">
      <Download className="h-5 w-5 shrink-0 text-marca" />
      <p className="flex-1">Instale o app e peça direto da tela do celular.</p>
      {convite ? (
        <Botao tamanho="p" onClick={() => convite.prompt().then(() => setConvite(null))}>
          Instalar
        </Botao>
      ) : (
        <Botao tamanho="p" onClick={() => setPassos(true)}>
          Como instalar
        </Botao>
      )}
      <BotaoIcone
        rotulo="Agora não"
        className="-mr-1 h-8 w-8"
        onClick={() => {
          dispensarInstalar();
          setDispensado(true);
        }}
      >
        <X className="h-4 w-4" />
      </BotaoIcone>
      <ComoInstalarIOS aberta={passos} aoFechar={() => setPassos(false)} />
    </div>
  );
}

const SITUACAO: Record<StatusEntrega, string> = {
  recebido: 'Recebido',
  preparando: 'Preparando',
  saiu: 'Saiu para entrega',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
};

/** Pedidos feitos neste aparelho (e na conta, se logado) pelo Meu Cardápio. */
export function MeusPedidos() {
  const [pedidos, setPedidos] = useState(pedidosGuardados);
  const [status, setStatus] = useState<Record<string, StatusEntrega>>({});
  // Logado: junta os pedidos da conta (feitos em qualquer aparelho) com os guardados neste.
  useEffect(() => {
    if (!sessaoCliente.ler()) return;
    apiCliente
      .get<(PedidoGuardado & { status: StatusEntrega })[]>('/conta/pedidos')
      .then((daConta) => {
        setStatus((s) => ({ ...s, ...Object.fromEntries(daConta.map((p) => [p.codigo, p.status])) }));
        setPedidos((locais) =>
          [...daConta, ...locais.filter((l) => !daConta.some((p) => p.codigo === l.codigo))].sort((a, b) => Date.parse(b.criadoEm) - Date.parse(a.criadoEm)),
        );
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    aplicarMarca(null);
    document.title = 'Meus pedidos · Meu Cardápio';
    for (const p of pedidosGuardados().slice(0, 10))
      api
        .get<Entrega>(`/entrega/${p.rid}/pedidos/${p.codigo}`)
        .then((e) => setStatus((s) => ({ ...s, [p.codigo]: e.status })))
        .catch(() => {}); // pedido excluído pelo restaurante: fica sem situação
  }, []);

  return (
    <div className="mx-auto min-h-dvh max-w-2xl px-4 pb-16">
      <header className="flex items-center gap-3 py-4">
        <Link to={caminhos.inicio} className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-cartao" aria-label="Voltar aos restaurantes">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-lg font-extrabold">Meus pedidos</h1>
      </header>
      {!pedidos.length ? (
        <Vazio icone={<MapPin />} titulo="Nenhum pedido ainda">
          Os pedidos feitos neste aparelho e na sua conta aparecem aqui.
        </Vazio>
      ) : (
        <ul className="space-y-3">
          {pedidos.map((p) => (
            <li key={p.codigo}>
              <Link to={caminhos.pedido(p.rid, p.codigo)} className="cartao flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{p.restaurante}</p>
                  <p className="text-sm text-stone-500">
                    {tempoDesde(p.criadoEm, Date.now())} · {reais(p.total)}
                  </p>
                </div>
                {status[p.codigo] && <span className="shrink-0 text-sm font-semibold text-marca">{SITUACAO[status[p.codigo]]}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
