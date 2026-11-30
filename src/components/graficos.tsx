import { Fragment, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { cx } from './ui';

/**
 * Paleta categórica (ordem fixa, validada para daltonismo nas fatias vizinhas). A cor segue o
 * produto, não a posição: quem monta os dados escolhe a cor de cada fatia.
 * Três tons têm pouco contraste com o fundo, então a legenda sempre mostra nome e números.
 */
export const CORES_SERIES = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6', '#e34948'];
export const COR_OUTROS = '#a8a29e';

/** Animações ligam só depois de montar (e não para quem pediu menos movimento). */
function useEntrou(atraso = 30) {
  const [entrou, setEntrou] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setEntrou(true), atraso);
    return () => clearTimeout(t);
  }, [atraso]);
  return entrou;
}
const semMovimento = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export interface Fatia {
  chave: string;
  rotulo: string;
  valor: number;
  cor: string;
  detalhe?: string; // texto extra no destaque (ex.: "R$ 120,00")
}

function arco(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p = (a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1} Z`;
}

/** Gráfico de pizza com varredura animada ao abrir, separação entre fatias, destaque ao passar o mouse e legenda com números. */
export function Pizza({ fatias, unidade = 'un.', vazio, atraso = 0 }: { fatias: Fatia[]; unidade?: string; vazio?: ReactNode; atraso?: number }) {
  const id = useId().replace(/:/g, '');
  const entrou = useEntrou(30 + atraso);
  const [ativa, setAtiva] = useState<string | null>(null);
  const [dica, setDica] = useState<{ x: number; y: number } | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const total = fatias.reduce((s, f) => s + f.valor, 0);
  const pct = (v: number) => (total ? Math.round((v / total) * 1000) / 10 : 0);

  const geo = useMemo(() => {
    let a = -Math.PI / 2;
    return fatias.map((f) => {
      const a0 = a;
      a += total ? (f.valor / total) * Math.PI * 2 : 0;
      return { ...f, a0, a1: a };
    });
  }, [fatias, total]);

  if (!total) return <div className="flex h-44 items-center justify-center rounded-xl bg-stone-50 px-4 text-center text-sm text-stone-500">{vazio ?? 'Sem vendas no período.'}</div>;

  const C = 2 * Math.PI * 25;
  const atual = geo.find((g) => g.chave === ativa);
  const instantaneo = semMovimento();

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        ref={caixa}
        className="relative h-40 w-40 shrink-0"
        onMouseLeave={() => {
          setAtiva(null);
          setDica(null);
        }}
      >
        <svg viewBox="0 0 100 100" className="h-full w-full" role="img" aria-label={geo.map((g) => `${g.rotulo}: ${g.valor} ${unidade} (${pct(g.valor)}%)`).join('; ')}>
          <defs>
            <mask id={`m${id}`}>
              {/* Varredura: um anel que se desenha de 0 a 360° revelando as fatias. */}
              <circle
                cx="50"
                cy="50"
                r="25"
                fill="none"
                stroke="white"
                strokeWidth="52"
                transform="rotate(-90 50 50)"
                strokeDasharray={C}
                strokeDashoffset={entrou || instantaneo ? 0 : C}
                style={{ transition: instantaneo ? 'none' : 'stroke-dashoffset 900ms cubic-bezier(.22,.8,.3,1)' }}
              />
            </mask>
          </defs>
          <g mask={`url(#m${id})`}>
            {geo.map((g) =>
              g.a1 - g.a0 >= Math.PI * 2 - 1e-6 ? (
                <circle key={g.chave} cx="50" cy="50" r="48" fill={g.cor} />
              ) : (
                <path
                  key={g.chave}
                  d={arco(50, 50, 48, g.a0, g.a1)}
                  fill={g.cor}
                  className="cursor-default transition-opacity duration-150"
                  opacity={ativa && ativa !== g.chave ? 0.35 : 1}
                  onMouseEnter={() => setAtiva(g.chave)}
                  onMouseMove={(e) => {
                    const r = caixa.current?.getBoundingClientRect();
                    if (r) setDica({ x: e.clientX - r.left, y: e.clientY - r.top });
                  }}
                />
              ),
            )}
            {/* Separação de 2px (cor do fundo) entre as fatias. */}
            {geo.length > 1 &&
              geo.map((g) => (
                <line key={`s${g.chave}`} x1="50" y1="50" x2={50 + 48 * Math.cos(g.a0)} y2={50 + 48 * Math.sin(g.a0)} stroke="white" strokeWidth="1.2" pointerEvents="none" />
              ))}
          </g>
        </svg>
        {atual && dica && (
          <div
            className="pointer-events-none absolute z-10 w-max max-w-[12rem] -translate-x-1/2 -translate-y-full rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs text-white shadow-lg"
            style={{ left: dica.x, top: dica.y - 10 }}
          >
            <p className="font-semibold">{atual.rotulo}</p>
            <p className="text-stone-300">
              {atual.valor} {unidade} · {pct(atual.valor).toLocaleString('pt-BR')}%{atual.detalhe ? ` · ${atual.detalhe}` : ''}
            </p>
          </div>
        )}
      </div>
      <ul className="w-full min-w-0 space-y-1 text-sm">
        {geo.map((g, i) => (
          <li
            key={g.chave}
            onMouseEnter={() => setAtiva(g.chave)}
            onMouseLeave={() => setAtiva(null)}
            className={cx(
              'flex items-center gap-2 rounded-lg px-1.5 py-0.5 transition',
              ativa === g.chave && 'bg-stone-100',
              entrou || instantaneo ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0',
            )}
            style={{ transitionDuration: '350ms', transitionDelay: instantaneo ? '0ms' : `${300 + i * 60}ms` }}
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: g.cor }} />
            <span className="min-w-0 flex-1 truncate text-stone-800" title={g.rotulo}>
              {g.rotulo}
            </span>
            <span className="shrink-0 tabular-nums font-semibold text-stone-900">{g.valor}</span>
            <span className="w-12 shrink-0 text-right tabular-nums text-xs text-stone-500">{pct(g.valor).toLocaleString('pt-BR')}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface Coluna {
  chave: string;
  rotulo: string; // eixo x
  partes: { serie: string; valor: number }[];
  detalhe?: string; // título do destaque
}

/** Colunas empilhadas (ex.: salão + entregas por fechamento), crescendo da base ao abrir. */
export function ColunasEmpilhadas({
  colunas,
  series,
  formatar,
}: {
  colunas: Coluna[];
  series: { chave: string; rotulo: string; cor: string }[];
  formatar: (v: number) => string;
}) {
  const entrou = useEntrou();
  const instantaneo = semMovimento();
  const [ativa, setAtiva] = useState<string | null>(null);
  const maior = Math.max(1, ...colunas.map((c) => c.partes.reduce((s, p) => s + p.valor, 0)));
  // Escala "redonda" para as linhas de grade (3 linhas).
  const passo = (() => {
    const bruto = maior / 3;
    const pot = 10 ** Math.floor(Math.log10(bruto));
    return [1, 2, 2.5, 5, 10].map((m) => m * pot).find((m) => m >= bruto) ?? bruto;
  })();
  const topo = passo * Math.ceil(maior / passo);
  const linhas = Array.from({ length: Math.round(topo / passo) + 1 }, (_, i) => i * passo);
  const atual = colunas.find((c) => c.chave === ativa);

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-4 text-sm">
        {series.map((s) => (
          <span key={s.chave} className="flex items-center gap-1.5 text-stone-700">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.cor }} />
            {s.rotulo}
          </span>
        ))}
      </div>
      <div className="relative flex h-56 gap-2 pl-14">
        {/* Grade e eixo y (recessivos) */}
        {linhas.map((v) => (
          <div key={v} className="pointer-events-none absolute inset-x-0 flex items-center" style={{ bottom: `${(v / topo) * 100}%` }}>
            <span className="w-14 -translate-y-1/2 pr-2 text-right text-[11px] tabular-nums text-stone-400">{formatar(v)}</span>
            <span className={cx('h-px flex-1 -translate-y-1/2', v === 0 ? 'bg-stone-300' : 'bg-stone-100')} />
          </div>
        ))}
        {colunas.map((c, i) => {
          const soma = c.partes.reduce((s, p) => s + p.valor, 0);
          return (
            <div
              key={c.chave}
              className="relative z-[1] flex h-full min-w-0 flex-1 cursor-default flex-col justify-end"
              onMouseEnter={() => setAtiva(c.chave)}
              onMouseLeave={() => setAtiva(null)}
            >
              <div
                className="mx-auto flex w-full max-w-[2.75rem] origin-bottom flex-col-reverse gap-[2px]"
                style={{
                  height: `${(soma / topo) * 100}%`,
                  transform: entrou || instantaneo ? 'scaleY(1)' : 'scaleY(0)',
                  transition: instantaneo ? 'none' : `transform 700ms cubic-bezier(.22,.8,.3,1) ${i * 45}ms`,
                  opacity: ativa && ativa !== c.chave ? 0.45 : 1,
                }}
              >
                {series.map((s, k) => {
                  const v = c.partes.find((p) => p.serie === s.chave)?.valor ?? 0;
                  if (!v) return null;
                  const ultima = series.slice(k + 1).every((x) => !(c.partes.find((p) => p.serie === x.chave)?.valor ?? 0));
                  return <div key={s.chave} style={{ flexGrow: v, background: s.cor }} className={cx('min-h-[2px]', ultima && 'rounded-t')} />;
                })}
              </div>
            </div>
          );
        })}
        {atual && (
          <div className="pointer-events-none absolute right-0 top-0 z-10 rounded-lg bg-stone-900 px-3 py-2 text-xs text-white shadow-lg">
            <p className="mb-1 font-semibold">{atual.detalhe ?? atual.rotulo}</p>
            {series.map((s) => (
              <p key={s.chave} className="flex items-center gap-1.5 text-stone-200">
                <span className="h-2 w-2 rounded-sm" style={{ background: s.cor }} />
                {s.rotulo}: <b className="text-white">{formatar(atual.partes.find((p) => p.serie === s.chave)?.valor ?? 0)}</b>
              </p>
            ))}
            <p className="mt-1 border-t border-white/20 pt-1">Total: {formatar(atual.partes.reduce((x, p) => x + p.valor, 0))}</p>
          </div>
        )}
      </div>
      <div className="mt-1.5 flex gap-2 pl-14">
        {colunas.map((c) => (
          <span key={c.chave} className="min-w-0 flex-1 truncate text-center text-[11px] tabular-nums text-stone-500">
            {c.rotulo}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Escala sequencial (uma cor, do claro ao escuro) para intensidade. Zero fica na cor da superfície. */
const ESCALA_AZUL = ['#cde2fb', '#9ec5f4', '#6da7ec', '#3987e5', '#256abf', '#184f95'];
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0]; // semana começando na segunda

/**
 * Mapa de calor dia da semana × hora. `celulas`: [dia (0 = domingo), hora, quantidade].
 * Mostra só as horas com movimento (e as do meio), com destaque ao passar o mouse.
 */
export function MapaCalor({ celulas, unidade = 'pedidos' }: { celulas: [number, number, number][]; unidade?: string }) {
  const entrou = useEntrou(40);
  const instantaneo = semMovimento();
  const [ativa, setAtiva] = useState<string | null>(null);
  const mapa = new Map(celulas.map(([d, h, n]) => [`${d}-${h}`, n]));
  const horas = celulas.map(([, h]) => h);
  if (!horas.length) return <p className="rounded-xl bg-stone-50 py-10 text-center text-sm text-stone-500">Sem pedidos neste período.</p>;
  const de = Math.min(...horas);
  const ate = Math.max(...horas);
  const colunas = Array.from({ length: ate - de + 1 }, (_, i) => de + i);
  const maior = Math.max(...celulas.map(([, , n]) => n));
  // n / maior em 6 faixas: o maior valor fica no tom mais escuro; zero fica na cor da superfície.
  const cor = (n: number) => (n ? ESCALA_AZUL[Math.max(0, Math.ceil((n / maior) * ESCALA_AZUL.length) - 1)] : '#f5f5f4');
  const [d, h] = (ativa ?? '').split('-').map(Number);
  const n = ativa ? mapa.get(ativa) ?? 0 : 0;

  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <div className="inline-grid min-w-full gap-[3px]" style={{ gridTemplateColumns: `4.25rem repeat(${colunas.length}, minmax(1.5rem, 1fr))` }} onMouseLeave={() => setAtiva(null)}>
          <span />
          {colunas.map((c) => (
            <span key={c} className="pb-1 text-center text-[11px] tabular-nums text-stone-400">
              {c}h
            </span>
          ))}
          {ORDEM_DIAS.map((dia, linha) => (
            <Fragment key={dia}>
              <span className="flex items-center pr-2 text-xs font-medium text-stone-600">{DIAS[dia].slice(0, 3)}</span>
              {colunas.map((c, i) => {
                const chave = `${dia}-${c}`;
                const v = mapa.get(chave) ?? 0;
                return (
                  <span
                    key={chave}
                    onMouseEnter={() => setAtiva(chave)}
                    className={cx('h-7 rounded-[5px] ring-inset transition-[opacity,transform] duration-300', ativa === chave && 'ring-2 ring-stone-900')}
                    style={{
                      background: cor(v),
                      opacity: entrou || instantaneo ? (ativa && ativa !== chave ? 0.55 : 1) : 0,
                      transform: entrou || instantaneo ? 'scale(1)' : 'scale(.6)',
                      transitionDelay: entrou && !ativa && !instantaneo ? `${(i + linha) * 18}ms` : '0ms',
                    }}
                    aria-label={`${DIAS[dia]}, ${c}h: ${v} ${unidade}`}
                  />
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500">
        <p className="min-h-[1rem] font-medium text-stone-700">
          {ativa ? `${DIAS[d]}, ${h}h às ${h + 1}h: ${n} ${n === 1 ? unidade.replace(/s$/, '') : unidade}` : 'Passe o mouse (ou toque) num quadrado para ver o número.'}
        </p>
        <span className="flex items-center gap-1.5">
          Menos
          {['#f5f5f4', ...ESCALA_AZUL].map((c) => (
            <span key={c} className="h-3 w-3 rounded-[3px]" style={{ background: c }} />
          ))}
          Mais
        </span>
      </div>
    </div>
  );
}

/** Lista de barras horizontais (uma série): nome, barra proporcional e números. Cresce da esquerda ao abrir. */
export function BarrasLista({ itens, formatar, cor = CORES_SERIES[0] }: { itens: { rotulo: string; valor: number; extra?: string }[]; formatar: (v: number) => string; cor?: string }) {
  const entrou = useEntrou(60);
  const instantaneo = semMovimento();
  const total = itens.reduce((s, i) => s + i.valor, 0);
  const maior = Math.max(1, ...itens.map((i) => i.valor));
  if (!total) return <p className="rounded-xl bg-stone-50 py-8 text-center text-sm text-stone-500">Nada recebido neste período.</p>;
  return (
    <ul className="space-y-3">
      {itens.map((i, k) => (
        <li key={i.rotulo}>
          <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
            <span className="min-w-0 truncate font-medium text-stone-800">{i.rotulo}</span>
            <span className="shrink-0 tabular-nums">
              <b className="text-stone-900">{formatar(i.valor)}</b>
              <span className="ml-2 inline-block w-11 text-right text-xs text-stone-500">{((i.valor / total) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</span>
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-stone-100">
            <div
              className="h-full rounded-full"
              style={{
                width: entrou || instantaneo ? `${(i.valor / maior) * 100}%` : '0%',
                background: cor,
                transition: instantaneo ? 'none' : `width 800ms cubic-bezier(.22,.8,.3,1) ${k * 90}ms`,
              }}
            />
          </div>
          {i.extra && <p className="mt-0.5 text-xs text-stone-500">{i.extra}</p>}
        </li>
      ))}
    </ul>
  );
}
