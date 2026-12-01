import { ChefHat, Copy, CupSoda, ExternalLink, RefreshCw, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { QrCode } from '../../components/comuns';
import { Botao, Carregando, Interruptor, Titulo, Vazio, cx, useAvisos } from '../../components/ui';
import { gestao, mensagemDe, urlBaseSalva } from '../../lib/api';
import { plural } from '../../lib/formato';
import { useGestao } from './contexto';

interface CategoriaCozinha {
  id: number;
  nome: string;
  cozinha: boolean;
  automatico: boolean;
  sugestao: boolean;
  produtos: number;
}
interface Dados {
  token: string;
  categorias: CategoriaCozinha[];
}

/** Gestão da tela da cozinha: QR Code/link de acesso e quais categorias vão para a cozinha. */
export default function CozinhaGestao() {
  const { restaurante } = useGestao();
  const { avisar, confirmar } = useAvisos();
  const [dados, setDados] = useState<Dados | null>(null);
  const [salvando, setSalvando] = useState<number | null>(null);

  const carregar = useCallback(async () => {
    try {
      setDados(await gestao.get<Dados>('/cozinha'));
    } catch (e) {
      avisar(mensagemDe(e), 'erro');
    }
  }, [avisar]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  if (!dados) return <Carregando />;
  const base = (urlBaseSalva.ler() || window.location.origin).replace(/\/+$/, '');
  const link = `${base}/cozinha/${restaurante.id}?t=${dados.token}`;
  const vao = dados.categorias.filter((c) => c.cozinha).length;

  const definir = async (c: CategoriaCozinha, valor: boolean | null) => {
    setSalvando(c.id);
    try {
      const r = await gestao.put<{ categorias: CategoriaCozinha[] }>(`/cozinha/categorias/${c.id}`, { cozinha: valor });
      setDados({ ...dados, categorias: r.categorias });
    } catch (e) {
      avisar(mensagemDe(e), 'erro');
    } finally {
      setSalvando(null);
    }
  };

  return (
    <>
      <Titulo titulo="Cozinha" subtitulo="Tela para o tablet ou celular da cozinha: chegam só os pedidos de comida, e a cozinha avisa quando começa e quando fica pronto." />
      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <section className="cartao flex h-fit flex-col items-center p-6 text-center">
          <QrCode texto={link} tamanho={220} />
          <p className="mt-3 text-sm text-stone-600">Leia com a câmera do tablet ou celular da cozinha</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <a href={link} target="_blank" rel="noopener">
              <Botao tamanho="p" icone={<ExternalLink className="h-4 w-4" />}>
                Abrir a tela
              </Botao>
            </a>
            <Botao
              tamanho="p"
              variante="secundario"
              icone={<Copy className="h-4 w-4" />}
              onClick={async () => {
                await navigator.clipboard?.writeText(link).catch(() => {});
                avisar('Link copiado.');
              }}
            >
              Copiar link
            </Botao>
            <Botao
              tamanho="p"
              variante="fantasma"
              icone={<RefreshCw className="h-4 w-4" />}
              onClick={async () => {
                if (
                  await confirmar({
                    titulo: 'Gerar novo acesso da cozinha?',
                    texto: 'As telas da cozinha abertas agora saem e precisam ler o QR Code novo.',
                    confirmar: 'Gerar novo',
                    perigo: true,
                  })
                ) {
                  try {
                    setDados(await gestao.post<Dados>('/cozinha/novo-token'));
                    avisar('Novo acesso gerado. Leia o QR Code de novo na cozinha.');
                  } catch (e) {
                    avisar(mensagemDe(e), 'erro');
                  }
                }
              }}
            >
              Novo acesso
            </Botao>
          </div>
          <ol className="mt-5 w-full space-y-1.5 rounded-xl bg-stone-50 p-3 text-left text-xs text-stone-600">
            <li>1. Abra o link no tablet da cozinha.</li>
            <li>2. Toque em <b>Manter tela ligada</b> e deixe o som ligado.</li>
            <li>3. No navegador, use “Adicionar à tela de início” para abrir como app.</li>
          </ol>
        </section>

        <section className="cartao p-5">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">O que vai para a cozinha</h2>
            <span className="text-sm text-stone-500">{plural(vao, 'categoria vai', 'categorias vão')} para a cozinha</span>
          </div>
          <p className="mb-4 text-sm text-stone-500">
            Categorias de bebida (pelo nome: Bebidas, Sucos, Cervejas, Cafés…) ficam de fora sozinhas. Ligue ou desligue para ajustar; num pedido misto, a cozinha vê só os itens dela.
          </p>
          {!dados.categorias.length ? (
            <Vazio icone={<ChefHat />} titulo="Nenhuma categoria no cardápio ainda" />
          ) : (
            <ul className="divide-y divide-stone-100 overflow-hidden rounded-xl border border-stone-200">
              {dados.categorias.map((c) => (
                <li key={c.id} className={cx('flex items-center gap-3 px-3 py-2.5', salvando === c.id && 'opacity-60')}>
                  <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', c.cozinha ? 'bg-amber-50 text-amber-700' : 'bg-sky-50 text-sky-700')}>
                    {c.cozinha ? <ChefHat className="h-4 w-4" /> : <CupSoda className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{c.nome}</p>
                    <p className="text-xs text-stone-500">
                      {plural(c.produtos, 'produto', 'produtos')} · {c.cozinha ? 'vai para a cozinha' : 'não vai (bebida)'}
                      {c.automatico ? ' · automático' : ''}
                    </p>
                  </div>
                  {!c.automatico && c.cozinha !== c.sugestao && (
                    <button
                      type="button"
                      onClick={() => definir(c, null)}
                      className="hidden items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-stone-500 hover:bg-stone-100 sm:flex"
                      title="Voltar a decidir pelo nome da categoria"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Automático
                    </button>
                  )}
                  <Interruptor ligado={c.cozinha} rotulo={`${c.nome} vai para a cozinha`} disabled={salvando === c.id} aoMudar={(v) => definir(c, v)} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
