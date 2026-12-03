import { caminhos } from '../../lib/vitrine';

/** Link curto para as telas onde a pessoa informa dados. Abre em outra aba para não perder o que foi digitado. */
export function LinkPrivacidade({ antes }: { antes: string }) {
  return (
    <p className="text-center text-xs text-stone-500">
      {antes}{' '}
      <a href={caminhos.privacidade} target="_blank" rel="noopener" className="font-semibold underline">
        Aviso de privacidade
      </a>
    </p>
  );
}
