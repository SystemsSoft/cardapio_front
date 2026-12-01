import { ArrowDownRight, ArrowRight, ArrowUpRight, Bike, Clock, CreditCard, Eye, EyeOff, Info, Lock, LockOpen, Minus, Receipt, Store, TrendingDown, TrendingUp, UtensilsCrossed, Wallet } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BarrasLista, COR_OUTROS, CORES_SERIES, ColunasEmpilhadas, MapaCalor, Pizza, type Fatia } from '../../components/graficos';
import { Botao, Campo, Carregando, Entrada, Janela, Selo, Titulo, cx, useAvisos } from '../../components/ui';
import { gestao, mensagemDe } from '../../lib/api';
import { dataHora, hojeLocal, hora, limiteDoDia, plural, reais } from '../../lib/formato';
import { useGestao } from './contexto';
import type { Fechamento } from '../../lib/tipos';

interface Vendido {
  produtoId: number | null;
  nome: string;
  quantidade: number;
  valor: number;
}
interface Canal {
  produtos: Vendido[];
  semVenda: number;
  quantidade: number;
  valor: number;
}
interface Metricas {
  faturamento: number;
  salao: number;
  delivery: number;
  fechamentos: number;
  ticketMesa: number;
  ticketEntrega: number;
  contas: number;
  entregas: number;
}
interface Painel {
  metricas: Metricas;
  anterior: (Metricas & { de: string; ate: string }) | null;
  pagamentos: { forma: string; valor: number; quantidade: number }[];
  picos: { salao: [number, number, number][]; delivery: [number, number, number][] };
  caixa: { fechamentos: Fechamento[]; totais: { fechamentos: number; mesasFechadas: number; faturamentoSubtotal: number; entregas: number; faturamentoEntregas: number } };
  vendas: { salao: Canal; delivery: Canal; todos: Canal };
  caixaAberto: boolean;
}
type ChaveCanal = 'salao' | 'delivery' | 'todos';

const CANAIS: { chave: ChaveCanal; titulo: string; icone: ReactNode }[] = [
  { chave: 'salao', titulo: 'Salão', icone: <UtensilsCrossed className="h-4 w-4" /> },
  { chave: 'delivery', titulo: 'Delivery', icone: <Bike className="h-4 w-4" /> },
  { chave: 'todos', titulo: 'Salão + delivery', icone: <Store className="h-4 w-4" /> },
];
const TOP = 5;
const chaveDe = (v: Vendido) => (v.produtoId != null ? `p${v.produtoId}` : `n${v.nome}`);
const dataCurta = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '');
const reaisCurto = (c: number) =>
  c >= 100000 ? `R$ ${(c / 100000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : `R$ ${Math.round(c / 100).toLocaleString('pt-BR')}`;

/**
 * A cor segue o produto nas três pizzas de uma linha (mesmo produto, mesma cor no salão, no delivery
 * e nos dois). Até 8 produtos distintos têm cor própria; o que passar disso entra em "Outros".
 */
function coresDaLinha(listas: Vendido[][]): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const l of listas)
    for (const v of l) {
      const k = chaveDe(v);
      if (!mapa.has(k) && mapa.size < CORES_SERIES.length) mapa.set(k, CORES_SERIES[mapa.size]);
    }
  return mapa;
}

/** Valores em dinheiro escondidos pelo "olho" (R$ ••••). Quantidades e porcentagens continuam à mostra. */
const MASCARA = 'R$ ••••';
const Dinheiro = createContext<{ oculto: boolean; dinheiro: (c: number) => string }>({ oculto: false, dinheiro: reais });
const useDinheiro = () => useContext(Dinheiro);

function fatiasDe(lista: Vendido[], cores: Map<string, string>, dinheiro: (c: number) => string, resto?: Vendido[]): Fatia[] {
  const fatias: Fatia[] = [];
  let outros = (resto ?? []).reduce((s, v) => s + v.quantidade, 0);
  let outrosValor = (resto ?? []).reduce((s, v) => s + v.valor, 0);
  for (const v of lista) {
    const cor = cores.get(chaveDe(v));
    if (!cor) {
      outros += v.quantidade;
      outrosValor += v.valor;
      continue;
    }
    fatias.push({ chave: chaveDe(v), rotulo: v.nome, valor: v.quantidade, cor, detalhe: dinheiro(v.valor) });
  }
  if (outros) fatias.push({ chave: 'outros', rotulo: 'Outros', valor: outros, cor: COR_OUTROS, detalhe: dinheiro(outrosValor) });
  return fatias;
}

/** Dashboard da gestão: fechamentos de caixa do período e produtos mais e menos vendidos. */
export default function Dashboard() {
  const { avisar } = useAvisos();
  const [oculto, setOculto] = useState(() => {
    try {
      return localStorage.getItem('cardapio:ocultarValores') === '1';
    } catch {
      return false;
    }
  });
  const alternarOculto = () =>
    setOculto((o) => {
      try {
        localStorage.setItem('cardapio:ocultarValores', o ? '0' : '1');
      } catch {
        /* sem armazenamento: vale só nesta visita */
      }
      return !o;
    });
  const valores = useMemo(() => ({ oculto, dinheiro: (c: number) => (oculto ? MASCARA : reais(c)) }), [oculto]);
  const dinheiro = valores.dinheiro;
  const [de, setDe] = useState(hojeLocal(-30));
  const [ate, setAte] = useState(hojeLocal());
  const [dados, setDados] = useState<Painel | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [versao, setVersao] = useState(0); // remonta os gráficos (anima de novo) a cada período
  const [infoTicket, setInfoTicket] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const q = new URLSearchParams();
      if (de) q.set('de', limiteDoDia(de));
      if (ate) q.set('ate', limiteDoDia(ate, true));
      q.set('fuso', String(-new Date().getTimezoneOffset()));
      setDados(await gestao.get<Painel>(`/dashboard?${q}`));
      setVersao((v) => v + 1);
    } catch (e) {
      avisar(mensagemDe(e), 'erro');
    } finally {
      setCarregando(false);
    }
  }, [de, ate, avisar]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const linhas = useMemo(() => {
    if (!dados) return null;
    const mais = Object.fromEntries(CANAIS.map((c) => [c.chave, dados.vendas[c.chave].produtos.slice(0, TOP)])) as Record<ChaveCanal, Vendido[]>;
    const menos = Object.fromEntries(
      CANAIS.map((c) => [c.chave, [...dados.vendas[c.chave].produtos].reverse().slice(0, TOP)]),
    ) as Record<ChaveCanal, Vendido[]>;
    const ordem: ChaveCanal[] = ['todos', 'salao', 'delivery'];
    return {
      mais: { listas: mais, cores: coresDaLinha(ordem.map((k) => mais[k])) },
      menos: { listas: menos, cores: coresDaLinha(ordem.map((k) => menos[k])) },
    };
  }, [dados]);

  const atalhos: [string, number | null][] = [
    ['Hoje', 0],
    ['7 dias', -7],
    ['30 dias', -30],
    ['Tudo', null],
  ];

  const t = dados?.caixa.totais;
  const m = dados?.metricas;
  const a = dados?.anterior ?? null;
  const colunas = (dados?.caixa.fechamentos ?? [])
    .slice(0, 14)
    .reverse()
    .map((f) => ({
      chave: String(f.id),
      rotulo: dataCurta(f.fechadoEm),
      detalhe: `Fechamento de ${new Date(f.fechadoEm ?? f.abertoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`,
      partes: [
        { serie: 'salao', valor: f.faturamentoSubtotal - f.faturamentoEntregas },
        { serie: 'entregas', valor: f.faturamentoEntregas },
      ],
    }));

  return (
    <Dinheiro.Provider value={valores}>
      <Titulo
        titulo="Dashboard"
        subtitulo="Caixa, fechamentos e os produtos que mais e menos vendem, no salão e no delivery."
        acoes={
          <button
            type="button"
            onClick={alternarOculto}
            aria-pressed={oculto}
            aria-label={oculto ? 'Mostrar valores' : 'Esconder valores'}
            title={oculto ? 'Mostrar valores' : 'Esconder valores'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 shadow-sm transition hover:bg-stone-50 hover:text-stone-900"
          >
            {oculto ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        }
      />
      <CartaoCaixa aoMudar={carregar} />
      <div className="cartao mb-5 flex flex-wrap items-end gap-3 p-4">
        <Campo rotulo="De">
          <Entrada type="date" value={de} max={ate || undefined} onChange={(e) => setDe(e.target.value)} />
        </Campo>
        <Campo rotulo="Até">
          <Entrada type="date" value={ate} min={de || undefined} onChange={(e) => setAte(e.target.value)} />
        </Campo>
        <div className="flex flex-wrap gap-1">
          {atalhos.map(([r, d]) => {
            const ativo = d == null ? !de && !ate : de === hojeLocal(d) && ate === hojeLocal();
            return (
              <Botao
                key={r}
                tamanho="p"
                variante={ativo ? 'secundario' : 'fantasma'}
                onClick={() => {
                  setDe(d == null ? '' : hojeLocal(d));
                  setAte(d == null ? '' : hojeLocal());
                }}
              >
                {r}
              </Botao>
            );
          })}
        </div>
      </div>

      {!dados || !linhas || !t ? (
        <Carregando />
      ) : (
        <div key={versao} className={carregando ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <div className="mb-2 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Numero rotulo="Faturamento" valor={dinheiro(m!.faturamento)} atual={m!.faturamento} antes={a?.faturamento} dica="Salão + delivery, sem serviço e sem taxa de entrega" />
            <Numero rotulo="Salão" valor={dinheiro(m!.salao)} atual={m!.salao} antes={a?.salao} dica={plural(t.mesasFechadas, 'mesa fechada', 'mesas fechadas')} />
            <Numero rotulo="Delivery" valor={dinheiro(m!.delivery)} atual={m!.delivery} antes={a?.delivery} dica={plural(t.entregas, 'entrega concluída', 'entregas concluídas')} />
            <Numero
              rotulo="Fechamentos de caixa"
              emDinheiro={false}
              valor={String(m!.fechamentos)}
              atual={m!.fechamentos}
              antes={a?.fechamentos}
              dica={dados.caixaAberto ? 'O caixa de agora entra quando for fechado' : 'Períodos fechados'}
            />
          </div>
          <p className="mb-5 text-xs text-stone-500">
            {a
              ? `As setas comparam com o período anterior, de mesmo tamanho: ${dataCurtaAno(a.de)} a ${dataCurtaAno(a.ate)}.`
              : 'Escolha um período com datas para comparar com o período anterior.'}
          </p>

          <div className="mb-6 grid gap-4 lg:grid-cols-5">
            <section className="cartao relative p-4 sm:p-5 lg:col-span-2">
              <h2 className="mb-4 flex items-center gap-2 pr-10 font-bold">
                <Receipt className="h-4 w-4 text-stone-500" /> Ticket médio
              </h2>
              <button
                type="button"
                onClick={() => setInfoTicket(true)}
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 sm:right-4 sm:top-4"
                aria-label="Como o ticket médio é calculado"
                title="Como é calculado"
              >
                <Info className="h-[18px] w-[18px]" />
              </button>
              <div className="grid grid-cols-2 gap-3">
                <Ticket rotulo="Por mesa" icone={<UtensilsCrossed className="h-4 w-4" />} valor={m!.ticketMesa} antes={a?.ticketMesa} dica={plural(m!.contas, 'conta fechada', 'contas fechadas')} />
                <Ticket rotulo="Por entrega" icone={<Bike className="h-4 w-4" />} valor={m!.ticketEntrega} antes={a?.ticketEntrega} dica={plural(m!.entregas, 'entrega', 'entregas')} />
              </div>
            </section>
            <section className="cartao p-4 sm:p-5 lg:col-span-3">
              <h2 className="mb-4 flex items-center gap-2 font-bold">
                <CreditCard className="h-4 w-4 text-stone-500" /> Formas de pagamento
              </h2>
              <BarrasLista
                itens={dados.pagamentos.map((p) => ({ rotulo: p.forma, valor: p.valor, extra: plural(p.quantidade, 'pagamento', 'pagamentos') }))}
                formatar={dinheiro}
              />
            </section>
          </div>

          <Picos picos={dados.picos} />
          {infoTicket && <JanelaCalculoTicket aoFechar={() => setInfoTicket(false)} />}

          <section className="cartao mb-6 p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bold">Fechamentos de caixa</h2>
                <p className="text-sm text-stone-500">
                  Faturamento de cada fechamento{colunas.length < t.fechamentos ? ` (os ${colunas.length} mais recentes)` : ''}, sem serviço e sem taxa de entrega.
                </p>
              </div>
              <Link to="../caixa" className="inline-flex items-center gap-1 text-sm font-semibold text-marca hover:underline">
                Ver fechamentos <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            {colunas.length ? (
              <ColunasEmpilhadas
                colunas={colunas}
                series={[
                  { chave: 'salao', rotulo: 'Salão', cor: CORES_SERIES[0] },
                  { chave: 'entregas', rotulo: 'Delivery', cor: CORES_SERIES[1] },
                ]}
                formatar={(v) => (oculto ? MASCARA : reaisCurto(v))}
              />
            ) : (
              <p className="rounded-xl bg-stone-50 py-10 text-center text-sm text-stone-500">Nenhum caixa fechado neste período.</p>
            )}
          </section>

          <LinhaPizzas
            titulo="Mais vendidos"
            icone={<TrendingUp className="h-5 w-5 text-emerald-700" />}
            texto="Os 5 produtos com mais unidades vendidas; o restante aparece como “Outros”."
            dados={dados}
            listas={linhas.mais.listas}
            cores={linhas.mais.cores}
            comOutros
          />
          <LinhaPizzas
            titulo="Menos vendidos"
            icone={<TrendingDown className="h-5 w-5 text-red-700" />}
            texto="Os 5 produtos com menos unidades vendidas (entre os que venderam pelo menos uma)."
            dados={dados}
            listas={linhas.menos.listas}
            cores={linhas.menos.cores}
            atrasoBase={300}
          />
        </div>
      )}
    </Dinheiro.Provider>
  );
}

/** Abrir e fechar o caixa (antes ficava na tela de Mesas). Sem caixa aberto não dá para fechar contas nem concluir entregas. */
function CartaoCaixa({ aoMudar }: { aoMudar: () => void }) {
  const { estado, recarregarEstado } = useGestao();
  const { dinheiro } = useDinheiro();
  const { avisar, confirmar } = useAvisos();
  const [ocupado, setOcupado] = useState(false);
  if (!estado) return null;
  const r = estado.resumoDoDia;
  const abertas = estado.mesas.filter((m) => m.sessao).length;

  const depois = () => {
    recarregarEstado();
    aoMudar();
  };

  const abrir = async () => {
    setOcupado(true);
    try {
      const t = await gestao.post<Fechamento>('/turno/abrir');
      avisar(`Caixa aberto às ${hora(t.abertoEm)}.`);
      depois();
    } catch (e) {
      avisar(mensagemDe(e), 'erro');
    } finally {
      setOcupado(false);
    }
  };

  const fechar = async () => {
    if (
      !(await confirmar({
        titulo: 'Fechar o caixa?',
        texto: (
          <>
            Fecha o período aberto em <b>{dataHora(r.abertoEm)}</b> com {plural(r.mesasFechadas, 'mesa fechada', 'mesas fechadas')} e{' '}
            {reais(r.faturamentoSubtotal)}. Ele fica salvo em Fechamentos de caixa, e o caixa só volta a contar quando alguém clicar em{' '}
            <b>Abrir caixa</b>.
            {abertas > 0 && (
              <b className="mt-2 block text-amber-700">
                Ainda há {plural(abertas, 'mesa aberta', 'mesas abertas')} — elas só podem ser fechadas depois que o caixa for aberto de novo.
              </b>
            )}
          </>
        ),
        confirmar: 'Fechar caixa',
      }))
    )
      return;
    setOcupado(true);
    try {
      const f = await gestao.post<Fechamento>('/turno/fechar');
      avisar(`Caixa fechado: ${reais(f.faturamentoSubtotal)} em ${plural(f.mesasFechadas, 'mesa', 'mesas')}.`);
      depois();
    } catch (e) {
      avisar(mensagemDe(e), 'erro');
    } finally {
      setOcupado(false);
    }
  };

  return (
    <section className="cartao mb-5 flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${r.aberto ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>
          {r.aberto ? <LockOpen className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-bold">Caixa</h2>
            <Selo cor={r.aberto ? 'verde' : 'cinza'}>{r.aberto ? `Aberto desde ${hora(r.abertoEm)}` : 'Fechado'}</Selo>
          </div>
          <p className="mt-0.5 text-sm text-stone-600">
            {r.aberto ? (
              <>
                Vendido no período: <b className="text-stone-900">{dinheiro(r.faturamentoSubtotal)}</b> · {plural(r.mesasFechadas, 'mesa fechada', 'mesas fechadas')} · desde {dataHora(r.abertoEm)}
              </>
            ) : (
              <>
                {r.ultimoFechamentoEm ? `Fechado em ${dataHora(r.ultimoFechamentoEm)}. ` : ''}Abra o caixa para fechar contas das mesas e concluir entregas.
              </>
            )}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {r.aberto ? (
          <Botao variante="escuro" icone={<Lock className="h-4 w-4" />} carregando={ocupado} onClick={fechar}>
            Fechar caixa
          </Botao>
        ) : (
          <Botao icone={<LockOpen className="h-4 w-4" />} carregando={ocupado} onClick={abrir}>
            Abrir caixa
          </Botao>
        )}
        <Link to="../caixa">
          <Botao variante="secundario" icone={<Wallet className="h-4 w-4" />}>
            Anteriores
          </Botao>
        </Link>
      </div>
    </section>
  );
}

function LinhaPizzas({
  titulo,
  icone,
  texto,
  dados,
  listas,
  cores,
  comOutros,
  atrasoBase = 0,
}: {
  titulo: string;
  icone: ReactNode;
  texto: string;
  dados: Painel;
  listas: Record<ChaveCanal, Vendido[]>;
  cores: Map<string, string>;
  comOutros?: boolean;
  atrasoBase?: number;
}) {
  const { dinheiro } = useDinheiro();
  return (
    <section className="mb-6">
      <div className="mb-3 flex items-center gap-2">
        {icone}
        <div>
          <h2 className="font-bold">{titulo}</h2>
          <p className="text-sm text-stone-500">{texto}</p>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {CANAIS.map((c, i) => {
          const canal = dados.vendas[c.chave];
          const lista = listas[c.chave];
          const resto = comOutros ? canal.produtos.slice(TOP) : undefined;
          return (
            <article key={c.chave} className="cartao p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 font-semibold">
                  <span className="text-stone-500">{c.icone}</span>
                  {c.titulo}
                </h3>
                <span className="text-xs text-stone-500">{plural(canal.quantidade, 'unidade', 'unidades')}</span>
              </div>
              <Pizza fatias={fatiasDe(lista, cores, dinheiro, resto)} atraso={atrasoBase + i * 120} vazio={`Nenhuma venda ${c.chave === 'delivery' ? 'no delivery' : c.chave === 'salao' ? 'no salão' : ''} neste período.`} />
              {!comOutros && canal.semVenda > 0 && (
                <p className="mt-3 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
                  {plural(canal.semVenda, 'produto do cardápio não vendeu', 'produtos do cardápio não venderam')} nenhuma unidade
                  {c.chave === 'delivery' ? ' no delivery' : c.chave === 'salao' ? ' no salão' : ''}.
                </p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

const dataCurtaAno = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });

/** Seta com a variação em relação ao período anterior (verde subiu, vermelho caiu; sempre com ícone e número). */
function Variacao({ atual, antes, emDinheiro }: { atual: number; antes?: number; emDinheiro?: boolean }) {
  const { oculto, dinheiro } = useDinheiro();
  if (antes == null || (!atual && !antes)) return null;
  if (!antes)
    return <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800">novo</span>;
  const pct = ((atual - antes) / antes) * 100;
  const igual = Math.abs(pct) < 0.5;
  const Icone = igual ? Minus : pct > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      title={emDinheiro && oculto ? undefined : `Período anterior: ${emDinheiro ? dinheiro(antes) : antes.toLocaleString('pt-BR')}`}
      className={cx(
        'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums',
        igual ? 'bg-stone-100 text-stone-600' : pct > 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700',
      )}
    >
      <Icone className="h-3 w-3" />
      {igual ? 'igual' : `${Math.abs(pct).toLocaleString('pt-BR', { maximumFractionDigits: pct > -10 && pct < 10 ? 1 : 0 })}%`}
    </span>
  );
}

function Numero({ rotulo, valor, dica, atual, antes, emDinheiro = true }: { rotulo: string; valor: string; dica: string; atual: number; antes?: number; emDinheiro?: boolean }) {
  return (
    <div className="cartao p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{rotulo}</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
        <p className="text-xl font-bold tabular-nums">{valor}</p>
        <Variacao atual={atual} antes={antes} emDinheiro={emDinheiro} />
      </div>
      <p className="mt-0.5 text-xs text-stone-500">{dica}</p>
    </div>
  );
}

function Ticket({ rotulo, icone, valor, antes, dica }: { rotulo: string; icone: ReactNode; valor: number; antes?: number; dica: string }) {
  const { dinheiro } = useDinheiro();
  return (
    <div className="min-w-0 rounded-xl bg-stone-50 p-3">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-stone-500">
        {icone}
        {rotulo}
      </p>
      <p className="mt-1 whitespace-nowrap text-xl font-extrabold tracking-tight tabular-nums 2xl:text-2xl">{valor ? dinheiro(valor) : '—'}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <Variacao atual={valor} antes={antes} emDinheiro />
        <span className="text-xs text-stone-500">{dica}</span>
      </div>
    </div>
  );
}

/** Só a conta, em forma de fração: o que é somado em cima, por quanto se divide embaixo. */
function Fracao({ titulo, icone, cima, baixo }: { titulo: string; icone: ReactNode; cima: string; baixo: string }) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-stone-600">
        {icone}
        {titulo}
      </p>
      <div className="rounded-xl bg-stone-50 px-4 py-3">
        <div className="text-center text-sm font-medium text-stone-800">
          <p className="pb-2">{cima}</p>
          <div className="h-0.5 rounded-full bg-stone-800" />
          <p className="pt-2">{baixo}</p>
        </div>
      </div>
    </div>
  );
}

function JanelaCalculoTicket({ aoFechar }: { aoFechar: () => void }) {
  return (
    <Janela aberta aoFechar={aoFechar} titulo="Como é calculado o ticket médio" largura="max-w-md">
      <div className="space-y-5">
        <Fracao
          titulo="Por mesa"
          icone={<UtensilsCrossed className="h-4 w-4" />}
          cima="Soma do total de cada conta fechada no período"
          baixo="Número de contas fechadas"
        />
        <Fracao
          titulo="Por entrega"
          icone={<Bike className="h-4 w-4" />}
          cima="Soma de (itens + taxa de entrega) das entregas concluídas no período"
          baixo="Número de entregas concluídas"
        />
      </div>
    </Janela>
  );
}

const NOMES_DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

/** Horários e dias de pico: mapa de calor + as três respostas que importam (hora, dia e faixa mais movimentados). */
function Picos({ picos }: { picos: Painel['picos'] }) {
  const [canal, setCanal] = useState<ChaveCanal>('todos');
  const celulas = useMemo(() => {
    const soma = new Map<string, number>();
    const fontes = canal === 'todos' ? [...picos.salao, ...picos.delivery] : picos[canal];
    for (const [d, h, n] of fontes) soma.set(`${d}-${h}`, (soma.get(`${d}-${h}`) ?? 0) + n);
    return [...soma].map(([k, n]) => [...k.split('-').map(Number), n] as [number, number, number]);
  }, [picos, canal]);
  const total = celulas.reduce((s, [, , n]) => s + n, 0);
  const pico = [...celulas].sort((x, y) => y[2] - x[2])[0];
  const porDia = Array.from({ length: 7 }, (_, d) => celulas.filter(([x]) => x === d).reduce((s, [, , n]) => s + n, 0));
  const porHora = new Map<number, number>();
  for (const [, h, n] of celulas) porHora.set(h, (porHora.get(h) ?? 0) + n);
  const diaForte = porDia.indexOf(Math.max(...porDia));
  const horaForte = [...porHora].sort((x, y) => y[1] - x[1])[0];

  return (
    <section className="cartao mb-6 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-bold">
            <Clock className="h-4 w-4 text-stone-500" /> Horários e dias de pico
          </h2>
          <p className="text-sm text-stone-500">Quantos pedidos chegam em cada dia da semana e hora. Quanto mais escuro, mais movimento.</p>
        </div>
        <div className="flex rounded-xl bg-stone-100 p-1" role="tablist" aria-label="Canal">
          {[CANAIS[2], CANAIS[0], CANAIS[1]].map((c) => (
            <button
              key={c.chave}
              type="button"
              role="tab"
              aria-selected={canal === c.chave}
              onClick={() => setCanal(c.chave)}
              className={cx('rounded-lg px-3 py-1.5 text-sm font-semibold transition', canal === c.chave ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-800')}
            >
              {c.chave === 'todos' ? 'Todos' : c.titulo}
            </button>
          ))}
        </div>
      </div>
      {total > 0 && (
        <div className="mb-4 grid gap-2 sm:grid-cols-3">
          <Destaque rotulo="Horário de pico" valor={`${NOMES_DIAS[pico[0]]}, ${pico[1]}h`} dica={plural(pico[2], 'pedido', 'pedidos')} />
          <Destaque rotulo="Dia mais forte" valor={NOMES_DIAS[diaForte]} dica={plural(porDia[diaForte], 'pedido', 'pedidos')} />
          <Destaque rotulo="Hora mais forte" valor={`${horaForte[0]}h às ${horaForte[0] + 1}h`} dica={`${plural(horaForte[1], 'pedido', 'pedidos')} somando a semana`} />
        </div>
      )}
      <MapaCalor key={canal} celulas={celulas} />
    </section>
  );
}

function Destaque({ rotulo, valor, dica }: { rotulo: string; valor: string; dica: string }) {
  return (
    <div className="rounded-xl bg-stone-50 px-3 py-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">{rotulo}</p>
      <p className="font-bold text-stone-900">{valor.charAt(0).toUpperCase() + valor.slice(1)}</p>
      <p className="text-xs text-stone-500">{dica}</p>
    </div>
  );
}
