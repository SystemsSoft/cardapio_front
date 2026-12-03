import { CreditCard, ExternalLink, KeyRound, Percent, Save } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Aviso, Botao, Campo, Carregando, Entrada, Selo, Titulo, cx, useAvisos } from '../../components/ui';
import { gestao, mensagemDe } from '../../lib/api';
import { data, reais, telefone } from '../../lib/formato';
import type { PrecoAssinatura, Restaurante as TRestaurante } from '../../lib/tipos';
import { CampoSenha } from '../Acesso';
import { useGestao } from './contexto';

export default function Restaurante() {
  const { restaurante, setRestaurante } = useGestao();
  const { avisar } = useAvisos();
  const [f, setF] = useState({ nome: restaurante.nome, endereco: restaurante.endereco, telefone: restaurante.telefone });
  const [salvando, setSalvando] = useState(false);
  const [senha, setSenha] = useState('');
  const [trocando, setTrocando] = useState(false);
  const [erro, setErro] = useState('');

  return (
    <>
      <Titulo titulo="Dados e assinatura" subtitulo={`Usuário de acesso: @${restaurante.usuario} · ${restaurante.email}`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <section className="cartao space-y-4 p-5">
            <h2 className="font-bold">Dados do restaurante</h2>
            <Campo rotulo="Nome">
              <Entrada value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} maxLength={80} />
            </Campo>
            <Campo rotulo="Endereço">
              <Entrada value={f.endereco} onChange={(e) => setF({ ...f, endereco: e.target.value })} maxLength={200} />
            </Campo>
            <Campo rotulo="Telefone">
              <Entrada value={f.telefone} onChange={(e) => setF({ ...f, telefone: telefone(e.target.value) })} inputMode="tel" />
            </Campo>
            {erro && <Aviso tipo="erro">{erro}</Aviso>}
            <Botao
              icone={<Save className="h-4 w-4" />}
              carregando={salvando}
              onClick={async () => {
                setSalvando(true);
                setErro('');
                try {
                  setRestaurante(await gestao.put<TRestaurante>('/restaurante', f));
                  avisar('Dados salvos.');
                } catch (e) {
                  setErro(mensagemDe(e));
                } finally {
                  setSalvando(false);
                }
              }}
            >
              Salvar
            </Botao>
            <p className="text-xs text-stone-500">Para mudar o e-mail ou o usuário de acesso, fale com o suporte.</p>
          </section>

          <ComissaoGarcom />

          <section className="cartao space-y-4 p-5">
            <h2 className="font-bold">Trocar senha</h2>
            <Campo rotulo="Nova senha" dica="Mínimo de 8 caracteres. Os outros aparelhos logados serão desconectados.">
              <CampoSenha value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" />
            </Campo>
            <Botao
              variante="secundario"
              icone={<KeyRound className="h-4 w-4" />}
              carregando={trocando}
              disabled={senha.length < 8}
              onClick={async () => {
                setTrocando(true);
                try {
                  await gestao.post('/senha', { nova: senha });
                  setSenha('');
                  avisar('Senha alterada.');
                } catch (e) {
                  avisar(mensagemDe(e), 'erro');
                } finally {
                  setTrocando(false);
                }
              }}
            >
              Trocar senha
            </Botao>
          </section>
        </div>
        <Assinatura />
      </div>
    </>
  );
}

const OPCOES_COMISSAO = [0, 8, 10, 12, 15];
const textoPct = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });

/** Comissão do garçom (taxa de serviço) que já vem marcada ao fechar a conta. Dá para trocar em cada conta. */
function ComissaoGarcom() {
  const { restaurante, setRestaurante } = useGestao();
  const { avisar } = useAvisos();
  const [texto, setTexto] = useState(textoPct(restaurante.taxaServicoPadrao));
  const [salvando, setSalvando] = useState(false);
  const lido = texto.trim() === '' ? null : Number(texto.replace(',', '.'));
  const valido = lido != null && Number.isFinite(lido) && lido >= 0 && lido <= 30;
  const mudou = valido && Math.abs(lido! - restaurante.taxaServicoPadrao) > 0.001;

  const salvar = async () => {
    if (!valido) return avisar('A comissão precisa ficar entre 0% e 30%.', 'erro');
    setSalvando(true);
    try {
      const r = await gestao.put<TRestaurante>('/taxa-servico', { percentual: lido });
      setRestaurante(r);
      setTexto(textoPct(r.taxaServicoPadrao));
      avisar(r.taxaServicoPadrao ? `Comissão padrão: ${textoPct(r.taxaServicoPadrao)}%.` : 'Contas passam a abrir sem comissão.');
    } catch (e) {
      avisar(mensagemDe(e), 'erro');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <section className="cartao space-y-4 p-5">
      <div>
        <h2 className="font-bold">Comissão do garçom</h2>
        <p className="mt-1 text-sm text-stone-500">
          A taxa de serviço que já vem marcada ao fechar a conta, no caixa e no celular do garçom. Em cada conta ainda dá para trocar ou não cobrar.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {OPCOES_COMISSAO.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={valido && lido === v}
            onClick={() => setTexto(textoPct(v))}
            className={cx(
              'rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 transition',
              valido && lido === v ? 'bg-marca text-white ring-marca' : 'bg-white text-stone-700 ring-stone-200 hover:bg-stone-50',
            )}
          >
            {v === 0 ? 'Sem comissão' : `${v}%`}
          </button>
        ))}
        <label className="flex items-center gap-1.5 text-sm text-stone-600">
          <span>Outra:</span>
          <span className="relative">
            <Entrada
              id="comissao-padrao"
              value={texto}
              onChange={(e) => setTexto(e.target.value.replace(/[^\d.,]/g, '').slice(0, 5))}
              inputMode="decimal"
              aria-label="Porcentagem da comissão do garçom"
              className={cx('w-20 py-1.5 pr-7 text-right font-semibold', !valido && 'border-red-400')}
            />
            <Percent className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
          </span>
        </label>
      </div>
      {!valido && <p className="text-sm text-red-700">Use um valor de 0% a 30%.</p>}
      <Botao icone={<Save className="h-4 w-4" />} carregando={salvando} disabled={!mudou} onClick={salvar}>
        Salvar comissão
      </Botao>
    </section>
  );
}

const INTERVALOS: Record<string, [string, string]> = { month: ['mês', 'meses'], year: ['ano', 'anos'], week: ['semana', 'semanas'], day: ['dia', 'dias'] };

function Assinatura() {
  const { restaurante, setRestaurante } = useGestao();
  const { avisar } = useAvisos();
  const local = useLocation();
  const navegar = useNavigate();
  const ref = useRef<HTMLElement>(null);
  const [info, setInfo] = useState<{ preco: PrecoAssinatura | null; disponivel: boolean } | null>(null);
  const [indo, setIndo] = useState(false);
  const a = restaurante.assinatura;

  useEffect(() => {
    gestao
      .get<{ preco: PrecoAssinatura | null; disponivel: boolean }>('/assinatura')
      .then(setInfo)
      .catch(() => setInfo({ preco: null, disponivel: false }));
  }, []);

  useEffect(() => {
    if (local.hash === '#assinatura') ref.current?.scrollIntoView({ behavior: 'smooth' });
  }, [local.hash]);

  // Volta do Stripe: sincroniza na hora (sem esperar o webhook).
  useEffect(() => {
    const q = new URLSearchParams(local.search);
    const r = q.get('assinatura');
    if (!r) return;
    navegar('/gestao/restaurante#assinatura', { replace: true });
    if (r === 'ok') {
      gestao
        .post<TRestaurante>('/assinatura/sincronizar')
        .then((x) => {
          setRestaurante(x);
          avisar('Assinatura ativada. Obrigado! 🎉');
        })
        .catch((e) => avisar(mensagemDe(e), 'erro'));
    } else avisar('Pagamento não concluído.', 'info');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ir = async (rota: '/assinatura/checkout' | '/assinatura/portal') => {
    setIndo(true);
    try {
      const { url } = await gestao.post<{ url: string }>(rota);
      window.location.href = url;
    } catch (e) {
      avisar(mensagemDe(e), 'erro');
      setIndo(false);
    }
  };

  const selo = {
    // semPrazo: nunca assinou, sem data para acabar. Sem semPrazo: bônus de dias dado no /admin.
    teste: a.semPrazo ? (
      <Selo cor="azul">Teste grátis</Selo>
    ) : (
      <Selo cor="azul">Teste grátis · {a.diasRestantesTeste} {a.diasRestantesTeste === 1 ? 'dia' : 'dias'}</Selo>
    ),
    ativa: <Selo cor="verde">Ativa</Selo>,
    pendente: <Selo cor="amarelo">Pagamento pendente</Selo>,
    cancelada: <Selo cor="vermelho">Cancelada</Selo>,
  }[a.tipo];

  const p = info?.preco;
  const intervalo = p ? INTERVALOS[p.intervalo] ?? [p.intervalo, p.intervalo] : null;

  return (
    <section id="assinatura" ref={ref} className="cartao h-fit scroll-mt-24 space-y-4 p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">Assinatura</h2>
        {selo}
      </div>
      {!info ? (
        <Carregando />
      ) : (
        <>
          {p && intervalo && (
            <p className="text-3xl font-extrabold tracking-tight">
              {reais(p.centavos)}
              <span className="text-base font-medium text-stone-500">/{p.intervaloQuantidade > 1 ? `${p.intervaloQuantidade} ${intervalo[1]}` : intervalo[0]}</span>
            </p>
          )}
          <ul className="space-y-1 text-sm text-stone-600">
            {a.tipo === 'teste' && !a.semPrazo && <li>Seus dias extras de teste vão até {data(a.testeAte)}. Assine antes para não interromper os pedidos.</li>}
            {a.tipo === 'teste' && a.semPrazo && <li>Use o sistema o tempo que quiser, sem prazo. Assine quando fizer sentido para o seu restaurante.</li>}
            {a.tipo === 'ativa' && a.assinaturaAte && <li>{a.cancelaNoFim ? `Cancelada — funciona até ${data(a.assinaturaAte)}.` : `Próxima renovação em ${data(a.assinaturaAte)}.`}</li>}
            {a.tipo === 'pendente' && <li>A última cobrança foi recusada. O Stripe tentará de novo; atualize o cartão para evitar o bloqueio.</li>}
            {!a.liberado && <li className="font-semibold text-red-700">O sistema está pausado: os clientes não conseguem pedir pelo celular.</li>}
            <li>Pagamento seguro pelo Stripe (cartão de crédito). Cancele quando quiser.</li>
          </ul>
          {!info.disponivel ? (
            <Aviso tipo="alerta">A cobrança online ainda não foi configurada. Fale com o suporte do Cardápio Online.</Aviso>
          ) : (
            <div className="flex flex-wrap gap-2">
              {['teste', 'cancelada'].includes(a.tipo) && (
                <Botao icone={<CreditCard className="h-4 w-4" />} carregando={indo} onClick={() => ir('/assinatura/checkout')}>
                  Ativar assinatura
                </Botao>
              )}
              {a.temCadastroStripe && (
                <Botao variante="secundario" icone={<ExternalLink className="h-4 w-4" />} carregando={indo} onClick={() => ir('/assinatura/portal')}>
                  Gerenciar assinatura
                </Botao>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
