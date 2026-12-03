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

/** Manifest e service worker só no subdomínio: é ele que o cliente instala no celular. */
export function prepararInstalacao() {
  if (!noSubdominio) return;
  const link = document.createElement('link');
  link.rel = 'manifest';
  link.href = '/meucardapio.webmanifest';
  document.head.appendChild(link);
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
