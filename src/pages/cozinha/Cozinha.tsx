import { Bike, ChefHat, CheckCheck, Clock, MonitorSmartphone, RotateCcw, Undo2, UtensilsCrossed, Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useAgora } from '../../components/comuns';
import { Abas, Carregando, cx, useAvisos } from '../../components/ui';
import { textoAdicionais } from '../../lib/adicionais';
import { api, mensagemDe } from '../../lib/api';
import { aplicarMarca } from '../../lib/marca';
import { definirSom, liberarSom, somLigado, tocar } from '../../lib/som';
import { useTempoReal } from '../../lib/tempoReal';
import type { Marca } from '../../lib/tipos';

type StatusCozinha = 'recebido' | 'preparando' | 'pronto';
interface PedidoCozinha {
  tipo: 'mesa' | 'entrega';
  id: number;
  mesa: number | null;
  clienteNome: string;
  observacao: string;
  status: StatusCozinha;
  criadoEm: string;
  atualizadoEm: string;
  itens: { id: number; nome: string; quantidade: number; observacao: string; adicionais: { nome: string }[] }[];
  foraDaCozinha: number;
}
interface Estado {
  restaurante: string;
  marca: Marca;
  pedidos: PedidoCozinha[];
}

const COLUNAS: { status: StatusCozinha; titulo: string; ponto: string }[] = [
  { status: 'recebido', titulo: 'Novos', ponto: 'bg-sky-500' },
  { status: 'preparando', titulo: 'Em preparo', ponto: 'bg-amber-500' },
  { status: 'pronto', titulo: 'Prontos', ponto: 'bg-emerald-500' },
];
const chaveDe = (p: PedidoCozinha) => `${p.tipo}-${p.id}`;
const minutos = (iso: string, agora: number) => Math.max(0, Math.floor((agora - new Date(iso).getTime()) / 60000));

/** Tela da cozinha (tablet ou celular): pedidos com itens de cozinha, sem as bebidas, para mudar o status. */
export default function Cozinha() {
  const { rid = '' } = useParams();
  const [busca] = useSearchParams();
  const token = busca.get('t') || '';
  const q = `?t=${encodeURIComponent(token)}`;
  const { avisar } = useAvisos();
  const agora = useAgora(15000);
  const [estado, setEstado] = useState<Estado | null>(null);
  const [erro, setErro] = useState('');
  const [aba, setAba] = useState<StatusCozinha>('recebido');
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [som, setSom] = useState(somLigado());
  const [telaLigada, setTelaLigada] = useState(false);
  const trava = useRef<{ release: () => Promise<void> } | null>(null);
  const conhecidos = useRef<Set<string> | null>(null);

  const aplicar = useCallback(
    (e: Estado) => {
      // Pedido novo na tela: som e aviso (não na primeira carga).
      const chaves = new Set(e.pedidos.map(chaveDe));
      if (conhecidos.current) {
        const novos = e.pedidos.filter((p) => p.status === 'recebido' && !conhecidos.current!.has(chaveDe(p)));
        if (novos.length) {
          tocar('pedido');
          const p = novos[0];
          avisar(`🆕 Novo pedido · ${p.tipo === 'mesa' ? `Mesa ${p.mesa}` : `Delivery #${p.id}`}${novos.length > 1 ? ` e mais ${novos.length - 1}` : ''}`, 'info');
        }
      }
      conhecidos.current = chaves;
      setEstado(e);
    },
    [avisar],
  );

  const carregar = useCallback(async () => {
    try {
      const e = await api.get<Estado>(`/cozinha/${rid}${q}`);
      aplicarMarca(e.marca.cor);
      document.title = `Cozinha · ${e.restaurante}`;
      aplicar(e);
    } catch (e) {
      setErro(mensagemDe(e));
    }
  }, [rid, q, aplicar]);

  useEffect(() => {
    carregar();
    window.addEventListener('pointerdown', liberarSom, { once: true });
    const t = setInterval(carregar, 30000); // reserva, se o tempo real cair
    return () => clearInterval(t);
  }, [carregar]);

  const conectado = useTempoReal(estado ? { evento: 'cozinha:entrar', dados: { restauranteId: Number(rid), token } } : null, {
    'cozinha:evento': () => carregar(),
    'cozinha:desconectado': () => setErro('O acesso da cozinha foi trocado pelo gerente. Leia o novo QR Code.'),
  });

  // Manter a tela ligada (tablet na parede da cozinha).
  const ligarTela = async (ligar: boolean) => {
    try {
      if (ligar) {
        const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
        if (!nav.wakeLock) return avisar('Este navegador não deixa manter a tela ligada. Ajuste o tempo de tela nas configurações do aparelho.', 'info');
        trava.current = await nav.wakeLock.request('screen');
        setTelaLigada(true);
      } else {
        await trava.current?.release();
        trava.current = null;
        setTelaLigada(false);
      }
    } catch {
      avisar('Não foi possível manter a tela ligada.', 'erro');
    }
  };
  useEffect(() => {
    // O navegador solta a trava quando a aba some; pede de novo ao voltar.
    const voltar = () => document.visibilityState === 'visible' && telaLigada && ligarTela(true);
    document.addEventListener('visibilitychange', voltar);
    return () => document.removeEventListener('visibilitychange', voltar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [telaLigada]);

  const mudar = async (p: PedidoCozinha, status: StatusCozinha) => {
    setOcupado(chaveDe(p));
    try {
      const r = await api.post<{ pedidos: PedidoCozinha[] }>(`/cozinha/${rid}/pedidos/${p.tipo}/${p.id}/status${q}`, { status });
      if (estado) aplicar({ ...estado, pedidos: r.pedidos });
    } catch (e) {
      avisar(mensagemDe(e), 'erro');
      carregar();
    } finally {
      setOcupado(null);
    }
  };

  const por = useMemo(() => {
    const lista = estado?.pedidos ?? [];
    return Object.fromEntries(
      COLUNAS.map((c) => [
        c.status,
        lista
          .filter((p) => p.status === c.status)
          .sort((a, b) => (c.status === 'pronto' ? b.atualizadoEm.localeCompare(a.atualizadoEm) : a.criadoEm.localeCompare(b.criadoEm))),
      ]),
    ) as Record<StatusCozinha, PedidoCozinha[]>;
  }, [estado]);

  if (erro)
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <div className="text-5xl">🔒</div>
        <h1 className="text-xl font-bold">Acesso indisponível</h1>
        <p className="max-w-sm text-stone-600">{erro}</p>
      </div>
    );
  if (!estado) return <Carregando tela />;

  const cartoes = (lista: PedidoCozinha[], status: StatusCozinha) =>
    lista.length ? (
      lista.map((p) => <Cartao key={chaveDe(p)} pedido={p} agora={agora} ocupado={ocupado === chaveDe(p)} aoMudar={(s) => mudar(p, s)} />)
    ) : (
      <p className="rounded-2xl border-2 border-dashed border-stone-200 py-10 text-center text-sm text-stone-400">
        {status === 'recebido' ? 'Nenhum pedido novo' : status === 'preparando' ? 'Nada em preparo' : 'Nenhum pedido pronto'}
      </p>
    );

  return (
    <div className="min-h-dvh bg-stone-100">
      <header className="pt-seguro sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="flex items-center gap-3 px-4 py-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-marca text-white">
            <ChefHat className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-extrabold leading-tight">Cozinha</p>
            <p className="truncate text-xs text-stone-500">{estado.restaurante}</p>
          </div>
          <span
            className={cx('hidden items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex', conectado ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800')}
            title={conectado ? 'Recebendo pedidos na hora' : 'Reconectando… a tela atualiza a cada 30 segundos'}
          >
            {conectado ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {conectado ? 'Ao vivo' : 'Reconectando'}
          </span>
          <button
            type="button"
            onClick={() => ligarTela(!telaLigada)}
            aria-pressed={telaLigada}
            title={telaLigada ? 'A tela não apaga sozinha' : 'Manter a tela ligada'}
            className={cx('flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition', telaLigada ? 'bg-marca-clara text-marca-escura' : 'bg-stone-100 text-stone-600 hover:bg-stone-200')}
          >
            <MonitorSmartphone className="h-4 w-4" />
            <span className="hidden sm:inline">{telaLigada ? 'Tela ligada' : 'Manter tela ligada'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const n = !som;
              setSom(n);
              definirSom(n);
              if (n) tocar('pedido');
            }}
            aria-label={som ? 'Desligar som dos novos pedidos' : 'Ligar som dos novos pedidos'}
            title={som ? 'Som ligado' : 'Som desligado'}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-100 text-stone-600 hover:bg-stone-200"
          >
            {som ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5 text-red-500" />}
          </button>
        </div>
      </header>

      <main className="pb-seguro p-3 sm:p-4">
        {/* Celular: uma coluna por vez */}
        <div className="md:hidden">
          <Abas<StatusCozinha> className="mb-3" atual={aba} aoMudar={setAba} abas={COLUNAS.map((c) => ({ valor: c.status, rotulo: c.titulo, contador: por[c.status].length }))} />
          <div className="space-y-3">{cartoes(por[aba], aba)}</div>
        </div>
        {/* Tablet e computador: as três colunas */}
        <div className="hidden gap-4 md:grid md:grid-cols-3">
          {COLUNAS.map((c) => (
            <section key={c.status} className="min-w-0">
              <h2 className="mb-3 flex items-center gap-2 px-1 text-base font-bold">
                <span className={cx('h-3 w-3 rounded-full', c.ponto)} />
                {c.titulo}
                <span className="ml-auto rounded-full bg-white px-2.5 py-0.5 text-sm font-bold tabular-nums text-stone-700 shadow-sm">{por[c.status].length}</span>
              </h2>
              <div className="space-y-3">{cartoes(por[c.status], c.status)}</div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}

function Cartao({ pedido: p, agora, ocupado, aoMudar }: { pedido: PedidoCozinha; agora: number; ocupado: boolean; aoMudar: (s: StatusCozinha) => void }) {
  const min = minutos(p.criadoEm, agora);
  const espera = p.status === 'pronto' ? 'pronto' : min >= 20 ? 'atrasado' : min >= 10 ? 'atencao' : 'ok';
  return (
    <article
      className={cx(
        'overflow-hidden rounded-2xl bg-white shadow-sm ring-1 transition',
        espera === 'atrasado' ? 'ring-2 ring-red-400' : 'ring-stone-200',
        p.status === 'pronto' && 'opacity-80',
      )}
    >
      <div className={cx('flex items-center gap-2 px-4 py-2.5 text-white', p.tipo === 'mesa' ? 'bg-stone-900' : 'bg-violet-700')}>
        {p.tipo === 'mesa' ? <UtensilsCrossed className="h-4 w-4 shrink-0" /> : <Bike className="h-4 w-4 shrink-0" />}
        <span className="text-lg font-extrabold">{p.tipo === 'mesa' ? `Mesa ${p.mesa}` : `Delivery #${p.id}`}</span>
        <span
          className={cx(
            'ml-auto flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-bold tabular-nums',
            espera === 'atrasado' ? 'bg-red-500 text-white' : espera === 'atencao' ? 'bg-amber-400 text-stone-900' : 'bg-white/15 text-white',
          )}
          title="Tempo desde que o pedido chegou"
        >
          <Clock className="h-3.5 w-3.5" />
          {min < 1 ? 'agora' : `${min} min`}
        </span>
      </div>
      <div className="px-4 pb-3 pt-2.5">
        {p.clienteNome && <p className="mb-1.5 truncate text-sm font-semibold text-stone-500">{p.clienteNome}</p>}
        <ul className="space-y-1.5">
          {p.itens.map((i) => (
            <li key={i.id} className="text-[17px] leading-snug">
              <span className="font-extrabold tabular-nums">{i.quantidade}×</span> <span className="font-semibold">{i.nome}</span>
              {!!i.adicionais.length && <span className="block pl-7 text-[15px] font-semibold text-sky-800">{textoAdicionais(i.adicionais)}</span>}
              {i.observacao && <span className="ml-7 mt-0.5 inline-block rounded-md bg-amber-100 px-2 py-0.5 text-[15px] font-semibold text-amber-900">{i.observacao}</span>}
            </li>
          ))}
        </ul>
        {p.observacao && <p className="mt-2 rounded-lg bg-stone-50 px-2.5 py-1.5 text-sm italic text-stone-700">“{p.observacao}”</p>}
        {p.foraDaCozinha > 0 && (
          <p className="mt-2 text-xs text-stone-400">
            + {p.foraDaCozinha} {p.foraDaCozinha === 1 ? 'bebida (não é da cozinha)' : 'bebidas (não são da cozinha)'}
          </p>
        )}
      </div>
      <div className="border-t border-stone-100 p-3">
        {p.status === 'recebido' && (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => aoMudar('preparando')}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3.5 text-base font-bold text-white shadow-sm transition active:scale-[.98] disabled:opacity-60"
          >
            <ChefHat className="h-5 w-5" /> Começar preparo
          </button>
        )}
        {p.status === 'preparando' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={ocupado}
              onClick={() => aoMudar('recebido')}
              className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-500 transition hover:bg-stone-200 disabled:opacity-60"
              aria-label="Voltar para novos"
              title="Voltar para novos"
            >
              <Undo2 className="h-5 w-5" />
            </button>
            <button
              type="button"
              disabled={ocupado}
              onClick={() => aoMudar('pronto')}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-base font-bold text-white shadow-sm transition active:scale-[.98] disabled:opacity-60"
            >
              <CheckCheck className="h-5 w-5" /> Pronto
            </button>
          </div>
        )}
        {p.status === 'pronto' && (
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
              <CheckCheck className="h-4 w-4" /> {p.tipo === 'mesa' ? 'Garçom avisado' : 'Pronto para sair'}
            </span>
            <button
              type="button"
              disabled={ocupado}
              onClick={() => aoMudar('preparando')}
              className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-stone-500 hover:bg-stone-100 disabled:opacity-60"
            >
              <RotateCcw className="h-4 w-4" /> Voltar ao preparo
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
