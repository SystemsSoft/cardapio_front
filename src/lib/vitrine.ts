/** Meu Cardápio (app de delivery com todos os restaurantes): endereços, pedidos guardados no aparelho e instalação. */

export const noSubdominio = window.location.hostname.startsWith('meucardapio.');
export const BASE = noSubdominio ? '' : '/meu-cardapio';

export const caminhos = {
  inicio: BASE || '/',
  pedidos: `${BASE}/pedidos`,
  conta: `${BASE}/conta`,
  privacidade: `${BASE}/privacidade`,
  restaurante: (rid: string | number) => `${BASE}/r/${rid}`,
  pedido: (rid: string | number, codigo: string) => `${BASE}/r/${rid}/pedido/${codigo}`,
};

export interface PedidoGuardado {
  rid: number;
  codigo: string;
  restaurante: string;
  total: number;
  criadoEm: string;
}

const CHAVE = 'meucardapio:pedidos';

export function pedidosGuardados(): PedidoGuardado[] {
  try {
    const l = JSON.parse(localStorage.getItem(CHAVE) || '[]');
    return Array.isArray(l) ? (l as PedidoGuardado[]) : [];
  } catch {
    return [];
  }
}

export function lembrarPedido(p: PedidoGuardado) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify([p, ...pedidosGuardados()].slice(0, 30)));
  } catch {
    /* navegador sem armazenamento: o pedido segue acompanhável pelo link */
  }
}

/** Manifest e service worker só no subdomínio: é ele que o cliente instala no celular.
 *  O manifest e as tags do iPhone já vêm no index.html (script no <head>); aqui fica só a garantia. */
export function prepararInstalacao() {
  if (!noSubdominio) return;
  if (!document.querySelector('link[rel="manifest"]')) {
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = '/meucardapio.webmanifest';
    document.head.appendChild(link);
  }
  document.title = 'Meu Cardápio';
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    convite = e as ConviteInstalar;
    window.dispatchEvent(new Event('meucardapio:instalavel'));
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw-meucardapio.js').catch(() => {});
}

export type ConviteInstalar = Event & { prompt: () => Promise<void> };
let convite: ConviteInstalar | null = null;
export const conviteInstalar = () => convite;

const ua = navigator.userAgent;
/** iPhone ou iPad (o iPad se apresenta como Mac, mas tem tela de toque). Lá não existe o botão "Instalar" do Android. */
export const ehIOS = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
/** Navegador dentro de outro app (Instagram, Facebook, TikTok…): no iPhone ele não deixa adicionar à Tela de Início. */
export const navegadorEmbutido = /FBAN|FBAV|FB_IAB|Instagram|Line\/|TikTok|musical_ly|Snapchat|LinkedInApp/i.test(ua);
/** Aberto pelo ícone da Tela de Início (app instalado). */
export const appInstalado = () => window.matchMedia('(display-mode: standalone)').matches || !!(navigator as { standalone?: boolean }).standalone;

const CHAVE_DISPENSADO = 'meucardapio:instalar-dispensado';
const DIAS_DISPENSADO = 7;
/** "Agora não" no convite de instalar: some por uma semana. */
export function instalarDispensado() {
  const em = Number(localStorage.getItem(CHAVE_DISPENSADO) || 0);
  return Date.now() - em < DIAS_DISPENSADO * 864e5;
}
export function dispensarInstalar() {
  try {
    localStorage.setItem(CHAVE_DISPENSADO, String(Date.now()));
  } catch {
    /* sem armazenamento: o convite volta na próxima visita */
  }
}
