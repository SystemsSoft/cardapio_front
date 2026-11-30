import { ChevronDown, FileText, History } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Botao, Campo, Carregando, Entrada, Selo, Titulo, Vazio, cx, useAvisos } from '../../components/ui';
import { gestao, mensagemDe } from '../../lib/api';
import { nomeComAdicionais } from '../../lib/adicionais';
import { dataHora, hojeLocal, hora, limiteDoDia, plural, reais } from '../../lib/formato';
import type { ConfigFiscal, Sessao, SessaoHistorico } from '../../lib/tipos';
import { JanelaEmitirNota, STATUS_NOTA } from './compartilhado';
import { useGestao } from './contexto';

export default function Historico() {
  const { estado } = useGestao();
  const { avisar } = useAvisos();
  const [lista, setLista] = useState<SessaoHistorico[] | null>(null);
  const [totais, setTotais] = useState<{ contas: number; subtotal: number; servico: number; total: number } | null>(null);
  const [limite, setLimite] = useState(30);
  const [de, setDe] = useState(hojeLocal(-30));
  const [ate, setAte] = useState(hojeLocal());
  const [aberta, setAberta] = useState<number | null>(null);
  const [notaPara, setNotaPara] = useState<Sessao | null>(null);
  const [fiscalPronto, setFiscalPronto] = useState(false);

  useEffect(() => {
    gestao
      .get<ConfigFiscal>('/fiscal')
      .then((c) => setFiscalPronto(!c.pendencias.length))
      .catch(() => setFiscalPronto(false));
  }, []);

  const carregar = useCallback(async () => {
    try {
      const q = new URLSearchParams({ limite: String(limite), resumo: '1' });
      if (de) q.set('de', limiteDoDia(de));
      if (ate) q.set('ate', limiteDoDia(ate, true));
      const r = await gestao.get<{ contas: SessaoHistorico[]; totais: { contas: number; subtotal: number; servico: number; total: number } }>(`/historico?${q}`);
      setLista(r.contas);
      setTotais(r.totais);
    } catch (e) {
      avisar(mensagemDe(e), 'erro');
    }
  }, [limite, de, ate, avisar]);

  // Mudou o período: volta a mostrar do começo.
  useEffect(() => setLimite(30), [de, ate]);

  // Recarrega quando alguma mesa é fechada (o estado da gestão muda).
  const fechadas = estado?.resumoDoDia.mesasFechadas;
  useEffect(() => {
    carregar();
  }, [carregar, fechadas]);

  const atalhos: [string, number | null][] = [
    ['Hoje', 0],
    ['7 dias', -7],
    ['30 dias', -30],
    ['Tudo', null],
  ];

  return (
    <>
      <Titulo titulo="Histórico" subtitulo="Contas fechadas das mesas, da mais recente para a mais antiga." />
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

      {!lista ? (
        <Carregando />
      ) : (
        <>
      {totais && (
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
          <div className="cartao p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Contas fechadas</p>
            <p className="mt-1 text-xl font-bold">{totais.contas}</p>
          </div>
          <div className="cartao p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Total recebido</p>
            <p className="mt-1 text-xl font-bold">{reais(totais.total)}</p>
          </div>
          <div className="cartao col-span-2 p-4 lg:col-span-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Consumo + serviço</p>
            <p className="mt-1 text-base font-semibold text-stone-700">
              {reais(totais.subtotal)} <span className="text-stone-400">+</span> {reais(totais.servico)}
            </p>
          </div>
        </div>
      )}
      {!lista.length ? (
        <Vazio icone={<History />} titulo={de || ate ? 'Nenhuma conta fechada neste período' : 'Nenhuma conta fechada ainda'} />
      ) : (
        <div className="cartao divide-y divide-stone-100 overflow-hidden">
          {lista.map((s) => {
            const nota = s.nfce;
            const podeEmitir = !nota || ['rejeitada', 'cancelada', 'inutilizada', 'substituida'].includes(nota.status);
            return (
              <div key={s.id}>
                <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-3">
                  <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setAberta(aberta === s.id ? null : s.id)}>
                    <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-stone-900 leading-none text-white" aria-hidden>
                      <span className="text-[9px] font-semibold uppercase tracking-wider text-stone-300">Mesa</span>
                      <span className="mt-0.5 text-base font-bold">{s.mesa}</span>
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold">
                        Mesa {s.mesa} <span className="font-normal text-stone-400">·</span> {reais(s.total)}
                      </p>
                      <p className="truncate text-xs text-stone-500">
                        {dataHora(s.fechadaEm)} · {s.formaPagamento || 'sem forma de pagamento'}
                      </p>
                    </div>
                    <ChevronDown className={cx('ml-auto h-4 w-4 shrink-0 text-stone-400 transition', aberta === s.id && 'rotate-180')} />
                  </button>
                  <div className="shrink-0 pl-[3.25rem] sm:pl-0">
                    {nota && !podeEmitir ? (
                      <Link to={`../notas?nota=${nota.id}`}>
                        <Selo cor={STATUS_NOTA[nota.status]?.cor}>
                          NFC-e {nota.numero} · {STATUS_NOTA[nota.status]?.rotulo}
                        </Selo>
                      </Link>
                    ) : (
                      fiscalPronto && (
                      <Botao tamanho="p" variante="secundario" icone={<FileText className="h-4 w-4" />} onClick={() => setNotaPara(s)}>
                        {nota ? 'Emitir de novo' : 'Emitir nota'}
                      </Botao>
                      )
                    )}
                  </div>
                </div>
                {aberta === s.id && (
                  <div className="bg-stone-50 px-4 py-3 text-sm">
                    {s.pedidos.map((p) => (
                      <div key={p.id} className={cx('mb-2', p.status === 'cancelado' && 'line-through opacity-50')}>
                        <p className="text-xs font-semibold text-stone-500">
                          Pedido #{p.id} · {hora(p.criadoEm)} {p.clienteNome && `· ${p.clienteNome}`}
                        </p>
                        {p.itens.map((i) => (
                          <p key={i.id} className="flex justify-between">
                            <span>
                              {i.quantidade}× {nomeComAdicionais(i)}
                            </span>
                            <span>{reais(i.total)}</span>
                          </p>
                        ))}
                      </div>
                    ))}
                    <p className="flex justify-between border-t border-stone-200 pt-2 text-stone-600">
                      <span>Subtotal {reais(s.subtotal)} {s.taxaServico > 0 ? `+ serviço ${s.taxaServicoPercentual.toLocaleString('pt-BR')}% (${reais(s.taxaServico)})` : '· sem taxa de serviço'}</span>
                      <b className="text-stone-900">{reais(s.total)}</b>
                    </p>
                    {!!s.pagamentos?.length && (
                      <div className="mt-2 rounded-lg bg-white p-2.5">
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-stone-500">Conta dividida</p>
                        {s.pagamentos.map((p, i) => (
                          <p key={i} className="flex justify-between gap-2">
                            <span>
                              {p.nome} <span className="text-stone-500">· {p.formaPagamento}</span>
                            </span>
                            <span className="font-semibold">{reais(p.valor)}</span>
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {lista.length >= limite && (
        <div className="mt-4 text-center">
          <p className="mb-2 text-sm text-stone-500">
            Mostrando {lista.length} de {totais ? plural(totais.contas, 'conta', 'contas') : 'várias contas'} do período.
          </p>
          <Botao variante="secundario" onClick={() => setLimite((l) => Math.min(200, l + 50))} disabled={limite >= 200}>
            Carregar mais
          </Botao>
        </div>
      )}
        </>
      )}
      <JanelaEmitirNota sessao={notaPara} aoFechar={() => setNotaPara(null)} aoEmitir={carregar} />
    </>
  );
}
