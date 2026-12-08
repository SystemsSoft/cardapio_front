import { Check, Copy, Ellipsis, Share, Smartphone, SquarePlus } from 'lucide-react';
import { useState } from 'react';
import { Aviso, Botao, Janela } from '../../components/ui';
import { navegadorEmbutido } from '../../lib/vitrine';

/** Passo a passo para instalar no iPhone/iPad, onde não existe o botão "Instalar" do Android:
 *  o app entra pela opção "Adicionar à Tela de Início" do menu Compartilhar. */
export function ComoInstalarIOS({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiado(true);
    } catch {
      /* sem permissão de copiar: a pessoa digita o endereço mostrado */
    }
  };

  return (
    <Janela
      aberta={aberta}
      aoFechar={aoFechar}
      titulo="Instalar no iPhone ou iPad"
      largura="max-w-md"
      rodape={
        <Botao largo onClick={aoFechar}>
          Entendi
        </Botao>
      }
    >
      {navegadorEmbutido && (
        <Aviso tipo="alerta" className="mb-4" titulo="Abra no Safari primeiro">
          Este navegador fica dentro de outro app e não instala. Toque em <Ellipsis className="inline h-4 w-4 align-text-bottom" /> e em “Abrir no navegador”, ou copie o
          endereço e cole no Safari.
          <span className="mt-2 flex flex-wrap items-center gap-2">
            <strong className="break-all">{window.location.host}</strong>
            <Botao tamanho="p" variante="secundario" icone={copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} onClick={copiar}>
              {copiado ? 'Copiado' : 'Copiar'}
            </Botao>
          </span>
        </Aviso>
      )}
      <ol className="space-y-4 text-sm">
        <Passo n={1} icone={<Share className="h-5 w-5" />}>
          Toque em <strong>Compartilhar</strong>. No iOS 26, ele fica no botão <Ellipsis className="inline h-4 w-4 align-text-bottom" /> ao lado do endereço; nas versões
          anteriores, na barra de baixo do Safari.
        </Passo>
        <Passo n={2} icone={<SquarePlus className="h-5 w-5" />}>
          Escolha <strong>Adicionar à Tela de Início</strong>. Se não aparecer, role a lista ou toque em “Ver mais”.
        </Passo>
        <Passo n={3} icone={<Check className="h-5 w-5" />}>
          Deixe <strong>Abrir como App Web</strong> ligado (se aparecer) e toque em <strong>Adicionar</strong>.
        </Passo>
        <Passo n={4} icone={<Smartphone className="h-5 w-5" />}>
          Pronto: abra o <strong>Meu Cardápio</strong> pelo ícone na tela do celular e faça os próximos pedidos por ele.
        </Passo>
      </ol>
    </Janela>
  );
}

function Passo({ n, icone, children }: { n: number; icone: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-marca-clara text-marca">
        {icone}
        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-marca text-[11px] font-bold text-white">{n}</span>
      </span>
      <p className="pt-0.5 leading-relaxed">{children}</p>
    </li>
  );
}
