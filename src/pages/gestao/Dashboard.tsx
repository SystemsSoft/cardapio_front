import { ArrowRight, Bike, Lock, LockOpen, Store, TrendingDown, TrendingUp, UtensilsCrossed, Wallet } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { COR_OUTROS, CORES_SERIES, ColunasEmpilhadas, Pizza, type Fatia } from '../../components/graficos';
import { Botao, Campo, Carregando, Entrada, Selo, Titulo, useAvisos } from '../../components/ui';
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
interface Painel {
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

function fatiasDe(lista: Vendido[], cores: Map<string, string>, resto?: Vendido[]): Fatia[] {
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
    fatias.push({ chave: chaveDe(v), rotulo: v.nome, valor: v.quantidade, cor, detalhe: reais(v.valor) });
  }
  if (outros) fatias.push({ chave: 'outros', rotulo: 'Outros', valor: outros, cor: COR_OUTROS, detalhe: reais(outrosValor) });
  return fatias;
}

/** Dashboard da gestão: fechamentos de caixa do período e produtos mais e menos vendidos. */
export default function Dashboard() {
  const { avisar } = useAvisos();
  const [de, setDe] = useState(hojeLocal(-30));
  const [ate, setAte] = useState(hojeLocal());
  const [dados, setDados] = useState<Painel | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [versao, setVersao] = useState(0); // remonta os gráficos (anima de novo) a cada período

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const q = new URLSearchParams();
      if (de) q.set('de', limiteDoDia(de));
      if (ate) q.set('ate', limiteDoDia(ate, true));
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
  const salao = t ? t.faturamentoSubtotal - t.faturamentoEntregas : 0;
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
    <>
      <Titulo titulo="Dashboard" subtitulo="Caixa, fechamentos e os produtos que mais e menos vendem, no salão e no delivery." />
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
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Numero rotulo="Faturamento" valor={reais(t.faturamentoSubtotal)} dica="Salão + delivery, sem serviço e sem taxa de entrega" />
            <Numero rotulo="Salão" valor={reais(salao)} dica={plural(t.mesasFechadas, 'mesa fechada', 'mesas fechadas')} />
            <Numero rotulo="Delivery" valor={reais(t.faturamentoEntregas)} dica={plural(t.entregas, 'entrega concluída', 'entregas concluídas')} />
            <Numero rotulo="Fechamentos de caixa" valor={String(t.fechamentos)} dica={dados.caixaAberto ? 'O caixa de agora entra quando for fechado' : 'Períodos fechados'} />
          </div>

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
                formatar={reaisCurto}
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
    </>
  );
}

/** Abrir e fechar o caixa (antes ficava na tela de Mesas). Sem caixa aberto não dá para fechar contas nem concluir entregas. */
function CartaoCaixa({ aoMudar }: { aoMudar: () => void }) {
  const { estado, recarregarEstado } = useGestao();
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
                Vendido no período: <b className="text-stone-900">{reais(r.faturamentoSubtotal)}</b> · {plural(r.mesasFechadas, 'mesa fechada', 'mesas fechadas')} · desde {dataHora(r.abertoEm)}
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
              <Pizza fatias={fatiasDe(lista, cores, resto)} atraso={atrasoBase + i * 120} vazio={`Nenhuma venda ${c.chave === 'delivery' ? 'no delivery' : c.chave === 'salao' ? 'no salão' : ''} neste período.`} />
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

function Numero({ rotulo, valor, dica }: { rotulo: string; valor: string; dica: string }) {
  return (
    <div className="cartao p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{rotulo}</p>
      <p className="mt-1 text-xl font-bold tabular-nums">{valor}</p>
      <p className="mt-0.5 text-xs text-stone-500">{dica}</p>
    </div>
  );
}
