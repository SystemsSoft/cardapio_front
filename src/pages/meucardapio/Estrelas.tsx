import { Star } from 'lucide-react';
import { cx } from '../../components/ui';
import type { ResumoAvaliacoes } from '../../lib/tipos';

export const nota1 = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** "★ 4,8 (12) · " na frente do tipo de cozinha; nada sem avaliações. */
export function Nota({ avaliacao, sufixo = ' · ' }: { avaliacao?: ResumoAvaliacoes; sufixo?: string }) {
  if (!avaliacao?.total || avaliacao.media == null) return null;
  return (
    <span>
      <Star className="-mt-0.5 inline h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden /> <b className="text-stone-800">{nota1(avaliacao.media)}</b> ({avaliacao.total})
      {sufixo}
    </span>
  );
}

/** Cinco estrelas; com `aoEscolher` viram botões. */
export function Estrelas({ nota, aoEscolher, tamanho = 'h-5 w-5' }: { nota: number; aoEscolher?: (n: number) => void; tamanho?: string }) {
  return (
    <span className="inline-flex" role={aoEscolher ? 'radiogroup' : 'img'} aria-label={aoEscolher ? 'Sua nota' : `${nota} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const estrela = <Star className={cx(tamanho, n <= nota ? 'fill-amber-400 text-amber-400' : 'text-stone-300')} aria-hidden />;
        return aoEscolher ? (
          <button key={n} type="button" role="radio" aria-checked={n === nota} aria-label={`${n} estrela${n > 1 ? 's' : ''}`} onClick={() => aoEscolher(n)} className="p-1">
            {estrela}
          </button>
        ) : (
          <span key={n}>{estrela}</span>
        );
      })}
    </span>
  );
}
