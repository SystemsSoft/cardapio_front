import { BellRing, CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AreaTexto, Botao, useAvisos } from '../../components/ui';
import { api, mensagemDe } from '../../lib/api';
import type { Entrega } from '../../lib/tipos';
import { appInstalado, ehIOS, noSubdominio } from '../../lib/vitrine';
import { ComoInstalarIOS } from './ComoInstalar';
import { Estrelas } from './Estrelas';

function bytes(b64: string) {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

/** Botão "avise-me" do pedido. Só no app (subdomínio), onde existe o service worker. */
export function AvisarNoCelular({ rid, codigo }: { rid: string; codigo: string }) {
  const { avisar } = useAvisos();
  const chaveLocal = `meucardapio:avisos:${codigo}`;
  const [ligado, setLigado] = useState(() => localStorage.getItem(chaveLocal) === '1');
  const [ligando, setLigando] = useState(false);
  const [passos, setPassos] = useState(false);
  const suporta = noSubdominio && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  // No iPhone/iPad, notificação só existe no app instalado (iOS 16.4 ou mais novo).
  const iphoneSemInstalar = noSubdominio && !suporta && ehIOS && !appInstalado();
  if (!suporta && !iphoneSemInstalar) return null;

  const ligar = async () => {
    setLigando(true);
    try {
      if ((await Notification.requestPermission()) !== 'granted') throw new Error('As notificações estão bloqueadas. Libere nas configurações do navegador.');
      const reg = await navigator.serviceWorker.ready;
      const { chave } = await api.get<{ chave: string }>('/push/chave');
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(chave) }));
      await api.post(`/entrega/${rid}/pedidos/${codigo}/avisos`, { inscricao: sub.toJSON() });
      localStorage.setItem(chaveLocal, '1');
      setLigado(true);
    } catch (e) {
      avisar(mensagemDe(e), 'erro');
    } finally {
      setLigando(false);
    }
  };

  return (
    <section className="cartao mt-4 flex items-center gap-3 p-4 text-sm">
      {ligado ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> : <BellRing className="h-5 w-5 shrink-0 text-marca" />}
      <p className="flex-1">
        {iphoneSemInstalar
          ? 'No iPhone, os avisos do pedido chegam pelo app: instale o Meu Cardápio na Tela de Início.'
          : ligado
            ? 'Avisos ligados: você recebe uma notificação quando o pedido andar.'
            : 'Quer ser avisado quando o pedido andar?'}
      </p>
      {suporta && !ligado && (
        <Botao tamanho="p" carregando={ligando} onClick={ligar}>
          Avise-me
        </Botao>
      )}
      {iphoneSemInstalar && (
        <Botao tamanho="p" onClick={() => setPassos(true)}>
          Como instalar
        </Botao>
      )}
      <ComoInstalarIOS aberta={passos} aoFechar={() => setPassos(false)} />
    </section>
  );
}

export function AvaliarPedido({
  rid,
  codigo,
  avaliacao,
  aoAvaliar,
}: {
  rid: string;
  codigo: string;
  avaliacao: Entrega['avaliacao'];
  aoAvaliar: (a: NonNullable<Entrega['avaliacao']>) => void;
}) {
  const { avisar } = useAvisos();
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);
  // O pedido é recarregado a cada 10 s: guarda a nota enviada até o servidor devolvê-la.
  const [enviada, setEnviada] = useState(avaliacao ?? null);
  useEffect(() => {
    if (avaliacao) setEnviada(avaliacao);
  }, [avaliacao]);

  const enviar = async () => {
    setEnviando(true);
    try {
      const a = await api.post<NonNullable<Entrega['avaliacao']>>(`/entrega/${rid}/pedidos/${codigo}/avaliacao`, { nota, comentario });
      setEnviada(a);
      aoAvaliar(a);
    } catch (e) {
      avisar(mensagemDe(e), 'erro');
    } finally {
      setEnviando(false);
    }
  };

  if (enviada)
    return (
      <section className="cartao mt-4 flex items-center gap-3 p-4 text-sm">
        <span className="flex-1 font-semibold">Obrigado pela avaliação!</span>
        <Estrelas nota={enviada.nota} />
      </section>
    );
  return (
    <section className="cartao mt-4 space-y-3 p-5 text-center">
      <h2 className="font-bold">Como foi o seu pedido?</h2>
      <Estrelas nota={nota} aoEscolher={setNota} tamanho="h-8 w-8" />
      {nota > 0 && (
        <>
          <AreaTexto value={comentario} onChange={(e) => setComentario(e.target.value)} maxLength={300} rows={2} placeholder="Comentário (opcional). Só o restaurante lê." />
          <Botao largo carregando={enviando} onClick={enviar}>
            Enviar avaliação
          </Botao>
        </>
      )}
    </section>
  );
}
