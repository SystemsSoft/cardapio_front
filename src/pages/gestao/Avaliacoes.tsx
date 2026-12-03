import { Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Botao, Janela } from '../../components/ui';
import { gestao } from '../../lib/api';
import { tempoDesde } from '../../lib/formato';
import type { ResumoAvaliacoes } from '../../lib/tipos';
import { Estrelas, nota1 } from '../meucardapio/Estrelas';

type Dados = ResumoAvaliacoes & { itens: { nota: number; comentario: string; criadoEm: string; pedido: number; cliente: string }[] };

/** Nota média do Meu Cardápio no cartão de Entregas; abre a lista com os comentários. */
export default function Avaliacoes({ versao }: { versao: string }) {
  const [dados, setDados] = useState<Dados | null>(null);
  const [aberta, setAberta] = useState(false);
  useEffect(() => {
    gestao.get<Dados>('/avaliacoes').then(setDados).catch(() => {});
  }, [versao, aberta]);
  if (!dados?.total) return null;
  return (
    <>
      <Botao variante="fantasma" icone={<Star className="h-4 w-4 fill-amber-400 text-amber-400" />} onClick={() => setAberta(true)}>
        {nota1(dados.media!)} · {dados.total} {dados.total === 1 ? 'avaliação' : 'avaliações'}
      </Botao>
      {aberta && (
        <Janela aberta aoFechar={() => setAberta(false)} titulo="Avaliações do Meu Cardápio">
          <p className="mb-3 text-sm text-stone-500">Os clientes veem só a nota média. Os comentários aparecem apenas para você.</p>
          <ul className="divide-y divide-stone-100">
            {dados.itens.map((a) => (
              <li key={a.pedido} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <Estrelas nota={a.nota} tamanho="h-4 w-4" />
                  <span className="text-xs text-stone-500">{tempoDesde(a.criadoEm, Date.now())}</span>
                </div>
                <p className="mt-1 text-sm font-semibold">{a.cliente} · entrega #{a.pedido}</p>
                {a.comentario && <p className="text-sm text-stone-600">{a.comentario}</p>}
              </li>
            ))}
          </ul>
        </Janela>
      )}
    </>
  );
}
