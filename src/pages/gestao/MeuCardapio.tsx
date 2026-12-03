import { LocateFixed, MapPin, Search, Store } from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Aviso, Botao, Entrada, Interruptor, Janela, Selo, cx, useAvisos } from '../../components/ui';
import { gestao, mensagemDe } from '../../lib/api';
import { obterPosicao, posicaoDoEndereco } from '../../lib/geo';
import type { ConfigVitrine, HorarioDia } from '../../lib/tipos';
import { useGestao } from './contexto';
import Avaliacoes from './Avaliacoes';

const Mapa = lazy(() => import('../../components/Mapa'));

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const ORDEM = [1, 2, 3, 4, 5, 6, 0]; // na tela, a semana começa na segunda
const PADRAO = { abre: '18:00', fecha: '23:00' };

/** Cartão da página Entregas: aparecer ou não no Meu Cardápio. `versao` muda quando a config de entregas muda. */
export default function MeuCardapio({ versao }: { versao: string }) {
  const [config, setConfig] = useState<ConfigVitrine | null>(null);
  const [aberta, setAberta] = useState(false);
  const [erro, setErro] = useState('');

  const carregar = useCallback(() => {
    gestao.get<ConfigVitrine>('/vitrine').then(setConfig).catch((e) => setErro(mensagemDe(e)));
  }, []);
  useEffect(carregar, [carregar, versao]);

  if (erro) return <Aviso tipo="erro" className="mb-5">{erro}</Aviso>;
  if (!config) return null;

  const situacao = !config.participa
    ? 'Apareça na lista de restaurantes do Meu Cardápio e receba os pedidos aqui, em Entregas.'
    : config.visivel
      ? `Seu restaurante está na lista · ${config.tipoCozinha} · ${config.funcionamento.texto}`
      : config.pendencias[0] || 'Seu restaurante não está aparecendo no momento.';

  return (
    <section className="cartao mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-marca-clara text-marca">
        <Store className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          Meu Cardápio
          <Selo cor={config.visivel ? 'verde' : config.participa ? 'amarelo' : 'cinza'}>
            {config.visivel ? 'Aparecendo' : config.participa ? 'Falta ajustar' : 'Não participa'}
          </Selo>
        </p>
        <p className="text-xs text-stone-500">{situacao}</p>
      </div>
      <Avaliacoes versao={versao} />
      <Botao variante="secundario" onClick={() => setAberta(true)}>
        {config.participa ? 'Ajustar' : 'Quero aparecer'}
      </Botao>
      {aberta && (
        <JanelaVitrine
          config={config}
          aoFechar={() => setAberta(false)}
          aoSalvar={(c) => {
            setConfig(c);
            setAberta(false);
          }}
        />
      )}
    </section>
  );
}

function JanelaVitrine({ config, aoFechar, aoSalvar }: { config: ConfigVitrine; aoFechar: () => void; aoSalvar: (c: ConfigVitrine) => void }) {
  const { restaurante } = useGestao();
  const { avisar } = useAvisos();
  const [participa, setParticipa] = useState(true);
  const [tipo, setTipo] = useState(config.tipoCozinha);
  const [dias, setDias] = useState<HorarioDia[]>(() => (config.horarios.some(Boolean) ? config.horarios : DIAS.map(() => ({ ...PADRAO }))));
  const [origem, setOrigem] = useState(config.origem);
  const [buscando, setBuscando] = useState<'' | 'aparelho' | 'endereco'>('');
  const [dica, setDica] = useState<{ texto: string; erro?: boolean } | null>(null);
  const [salvando, setSalvando] = useState(false);

  const mudarDia = (i: number, h: HorarioDia) => setDias((l) => l.map((d, j) => (j === i ? h : d)));
  const primeiro = ORDEM.map((i) => dias[i]).find(Boolean);
  const repetir = () => primeiro && setDias((l) => l.map((d) => (d ? { ...primeiro } : null)));

  const buscarEndereco = async () => {
    if (!restaurante?.endereco) return setDica({ texto: 'Cadastre o endereço em Dados e assinatura, ou use a localização deste aparelho.', erro: true });
    setBuscando('endereco');
    setDica(null);
    const p = await posicaoDoEndereco(restaurante.endereco);
    setBuscando('');
    if (!p) return setDica({ texto: `Não achamos "${restaurante.endereco}" no mapa. Use a localização deste aparelho.`, erro: true });
    setOrigem(p);
    setDica({ texto: 'Achamos o endereço cadastrado. Se o pino não estiver na porta, arraste-o.' });
  };
  const usarAparelho = async () => {
    setBuscando('aparelho');
    setDica(null);
    try {
      const p = await obterPosicao();
      setOrigem({ latitude: p.latitude, longitude: p.longitude });
      setDica({ texto: 'Pino colocado onde este aparelho está. Confira se é a porta do restaurante.' });
    } catch (e) {
      setDica({ texto: mensagemDe(e), erro: true });
    } finally {
      setBuscando('');
    }
  };

  const salvar = async () => {
    setSalvando(true);
    try {
      const c = await gestao.put<ConfigVitrine>('/vitrine', {
        participa,
        tipoCozinha: tipo,
        horarios: dias,
        latitude: origem?.latitude ?? null,
        longitude: origem?.longitude ?? null,
      });
      avisar(!c.participa ? 'Seu restaurante saiu do Meu Cardápio.' : c.visivel ? 'Pronto: seu restaurante está no Meu Cardápio.' : `Salvo. ${c.pendencias[0] ?? ''}`);
      aoSalvar(c);
    } catch (e) {
      avisar(mensagemDe(e), 'erro');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Janela
      aberta
      aoFechar={aoFechar}
      titulo="Meu Cardápio"
      largura="max-w-2xl"
      cheiaNoCelular
      rodape={
        <Botao tamanho="g" largo carregando={salvando} onClick={salvar}>
          Salvar
        </Botao>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-3 rounded-2xl border border-stone-200 p-4">
          <Interruptor ligado={participa} rotulo="Aparecer no Meu Cardápio" aoMudar={setParticipa} />
          <div className="min-w-0">
            <p className="font-semibold">Aparecer no Meu Cardápio</p>
            <p className="text-xs text-stone-500">Clientes veem o nome, o logo, o endereço, o horário e a taxa de entrega do seu restaurante.</p>
          </div>
        </div>

        <label className="block">
          <span className="rotulo">Tipo de cozinha</span>
          <select className="campo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Escolha…</option>
            {config.tipos.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>

        <section>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">Horário de funcionamento</h3>
            <button type="button" onClick={repetir} className="text-xs font-semibold text-marca underline">
              Copiar o primeiro horário para os dias abertos
            </button>
          </div>
          <ul className="space-y-2">
            {ORDEM.map((i) => {
              const d = dias[i];
              return (
                <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2">
                  <Interruptor ligado={!!d} rotulo={`Abre ${DIAS[i]}`} aoMudar={(v) => mudarDia(i, v ? { ...(primeiro ?? PADRAO) } : null)} />
                  <span className={cx('w-20 text-sm font-semibold', !d && 'text-stone-400')}>{DIAS[i]}</span>
                  {d ? (
                    <span className="ml-auto flex items-center gap-1.5 text-sm text-stone-500">
                      <Entrada type="time" aria-label={`${DIAS[i]}: abre`} value={d.abre} onChange={(e) => mudarDia(i, { ...d, abre: e.target.value })} className="h-9 w-28 px-2" />
                      às
                      <Entrada type="time" aria-label={`${DIAS[i]}: fecha`} value={d.fecha} onChange={(e) => mudarDia(i, { ...d, fecha: e.target.value })} className="h-9 w-28 px-2" />
                    </span>
                  ) : (
                    <span className="ml-auto text-sm text-stone-400">Fechado</span>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-stone-500">Se fecha depois da meia-noite, é só informar a hora (ex.: 18:00 às 02:00).</p>
        </section>

        <section className="space-y-2">
          <h3 className="font-bold">Onde fica o restaurante</h3>
          {origem ? (
            <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-stone-200" />}>
              <Mapa latitude={origem.latitude} longitude={origem.longitude} editavel className="h-64" aoMudar={(latitude, longitude) => setOrigem({ latitude, longitude })} />
            </Suspense>
          ) : (
            <div className="flex h-32 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 bg-stone-50 p-4 text-center text-sm text-stone-500">
              <MapPin className="h-7 w-7 text-stone-300" />
              Marque a localização para o cliente ver a distância.
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Botao tamanho="p" variante="secundario" carregando={buscando === 'endereco'} icone={<Search className="h-4 w-4" />} onClick={buscarEndereco}>
              Buscar pelo endereço cadastrado
            </Botao>
            <Botao tamanho="p" variante="secundario" carregando={buscando === 'aparelho'} icone={<LocateFixed className="h-4 w-4" />} onClick={usarAparelho}>
              Usar a localização deste aparelho
            </Botao>
          </div>
          {dica && <p className={cx('text-sm', dica.erro ? 'text-red-700' : 'text-emerald-800')}>{dica.texto}</p>}
        </section>
      </div>
    </Janela>
  );
}
