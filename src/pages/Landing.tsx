import {
  Bell,
  BellRing,
  Bike,
  Boxes,
  Camera,
  ChefHat,
  CirclePlus,
  Clock,
  Columns3,
  Download,
  FileBarChart,
  FileText,
  LayoutDashboard,
  Link as IconeLink,
  LocateFixed,
  Palette,
  ReceiptText,
  Route,
  Search,
  Smartphone,
  Sparkles,
  Star,
  ToggleRight,
  Users,
  Utensils,
  Wallet,
  QrCode,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/comuns';
import { Botao } from '../components/ui';

type Recurso = { icone: LucideIcon; titulo: string; texto: string };

const GRUPOS: { icone: LucideIcon; titulo: string; sub: string; itens: Recurso[] }[] = [
  {
    icone: Utensils,
    titulo: 'No salão',
    sub: 'Mesa, cozinha e garçom',
    itens: [
      { icone: QrCode, titulo: 'Cardápio no QR Code', texto: 'O cliente lê o código da mesa, vê fotos e preços e pede do celular, sem baixar nada. A mesa toda pede junto.' },
      { icone: ChefHat, titulo: 'Cozinha em tempo real', texto: 'Os pedidos chegam na hora, com aviso sonoro. Mude o status e o cliente acompanha cada etapa.' },
      { icone: BellRing, titulo: 'Garçom no celular', texto: 'Avisos de mesa chamando, prato pronto e conta pedida, mesmo com a tela bloqueada.' },
      { icone: Users, titulo: 'Todas as mesas num mapa', texto: 'Quem está chamando, quanto cada mesa já consumiu e quem pediu a conta.' },
      { icone: CirclePlus, titulo: 'Adicionais', texto: 'Molho, bacon, borda: o cliente escolhe e o preço é somado sozinho.' },
      { icone: ReceiptText, titulo: 'Conta do seu jeito', texto: 'Junta ou dividida por pessoa, com taxa do garçom de 8 a 15% ou sem taxa.' },
    ],
  },
  {
    icone: Bike,
    titulo: 'No delivery',
    sub: 'Do pedido até a porta do cliente',
    itens: [
      { icone: IconeLink, titulo: 'Link e QR Code de delivery', texto: 'Mande pelo WhatsApp, coloque no Instagram, nas embalagens e no balcão.' },
      { icone: LocateFixed, titulo: 'Endereço pelo GPS', texto: 'O cliente marca a casa no mapa e paga na entrega: Pix, cartão, vale ou dinheiro.' },
      { icone: Route, titulo: 'Taxa fixa ou por distância', texto: 'Faixas de raio no mapa; a taxa sai pela localização do cliente.' },
      { icone: Bike, titulo: 'O cliente acompanha', texto: 'Recebido, preparando, saiu para entrega e entregue, atualizando sozinho.' },
      { icone: Columns3, titulo: 'Quadro de entregas', texto: 'Aviso sonoro, WhatsApp do cliente a um toque e rota no mapa.' },
      { icone: FileBarChart, titulo: 'Relatório do delivery', texto: 'Total, taxas, ticket médio e formas de pagamento, separado no caixa.' },
    ],
  },
  {
    icone: LayoutDashboard,
    titulo: 'Na gestão',
    sub: 'Números, caixa e nota fiscal',
    itens: [
      { icone: LayoutDashboard, titulo: 'Dashboard', texto: 'Faturamento, ticket médio, horários de pico e os pratos que mais e menos vendem.' },
      { icone: Wallet, titulo: 'Caixa por período', texto: 'Você abre e fecha quando quiser; cada fechamento fica no histórico.' },
      { icone: Boxes, titulo: 'Estoque automático', texto: 'Baixa a cada pedido; o item esgotado sai do cardápio sozinho.' },
      { icone: Sparkles, titulo: 'Cardápio por foto', texto: 'Fotografe o cardápio impresso e a inteligência artificial cadastra os itens para você revisar.' },
      { icone: Palette, titulo: 'Com a sua marca', texto: 'Logo, cores e capa no cardápio, e QR Codes das mesas prontos para imprimir.' },
      { icone: FileText, titulo: 'Nota fiscal NFC-e', texto: 'Direto na Sefaz ao fechar a conta, com CPF e cupom. Para restaurantes do RJ.' },
    ],
  },
];

const MEU_CARDAPIO: Recurso[] = [
  { icone: Search, titulo: 'Fácil de achar', texto: 'Busca por nome ou prato, tipo de cozinha e “perto de mim”.' },
  { icone: Clock, titulo: 'Aberto ou fechado', texto: 'Segue o seu horário: fora dele, o pedido não entra.' },
  { icone: Route, titulo: 'Taxa pela distância', texto: 'Calculada pela localização do cliente, com a sua tabela.' },
  { icone: Columns3, titulo: 'No seu painel', texto: 'Os pedidos caem no quadro de Entregas, com aviso sonoro.' },
  { icone: Bell, titulo: 'Cliente avisado', texto: 'Acompanha o pedido e recebe notificação no celular.' },
  { icone: Star, titulo: 'Avaliações', texto: 'Notas de 1 a 5 estrelas. Os comentários, só você lê.' },
  { icone: Download, titulo: 'Instala como app', texto: 'No Android e no iPhone, direto na tela inicial, sem loja.' },
  { icone: ToggleRight, titulo: 'Liga com um toque', texto: 'Ative em Entregas e informe o tipo de cozinha e o horário.' },
];

// Prints inteiros, cada um na moldura certa: telas largas numa janela de navegador, telas de celular num celular.
const TELAS_PC = [
  { img: 'gestao-mesas', titulo: 'Mapa de mesas', texto: 'Quem chamou o garçom, quanto cada mesa consumiu e quem pediu a conta.' },
  { img: 'gestao-pedidos', titulo: 'Pedidos da cozinha', texto: 'Os pedidos chegam na hora, com aviso sonoro, e avançam em um toque.' },
  { img: 'gestao-fechar-mesa', titulo: 'Fechar a conta', texto: 'Conta junta ou dividida, com a taxa do garçom do seu jeito.' },
  { img: 'gestao-estoque', titulo: 'Estoque', texto: 'Baixa a cada pedido; o item esgotado sai do cardápio sozinho.' },
];

const TELAS_CELULAR = [
  { img: 'cliente-cardapio', titulo: 'Cardápio do cliente' },
  { img: 'garcom', titulo: 'App do garçom' },
  { img: 'cliente-delivery', titulo: 'Delivery' },
  { img: 'gestao-dashboard', titulo: 'Dashboard' },
  { img: 'cliente-conta', titulo: 'Conta da mesa' },
];

const URL_MEU_CARDAPIO = 'https://meucardapio.cardapioonline.online';
// WhatsApp comercial: (24) 99206-2668, com a mensagem já escrita para agendar a visita
const URL_WHATSAPP = `https://wa.me/5524992062668?text=${encodeURIComponent('Olá! Vi o site do Cardápio Online e quero agendar uma visita sem compromisso.')}`;

function TelasDoSistema() {
  const [atual, setAtual] = useState(0);
  const tela = TELAS_PC[atual];
  return (
    <section className="overflow-hidden bg-gradient-to-b from-white via-stone-50 to-white py-20">
      <div className="mx-auto max-w-6xl px-5">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Feito para o celular e para o computador</h2>
          <p className="mt-3 text-stone-600">As telas reais do sistema: a gestão no computador e, no celular, o cliente, o garçom e você.</p>
        </div>

        {/* Computador: janela de navegador com o print inteiro e abas para trocar */}
        <div className="mt-12 flex flex-wrap justify-center gap-2">
          {TELAS_PC.map((t, i) => (
            <button
              key={t.img}
              type="button"
              onClick={() => setAtual(i)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${i === atual ? 'bg-stone-900 text-white shadow-cartao' : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:text-stone-900'}`}
            >
              {t.titulo}
            </button>
          ))}
        </div>
        <p className="mt-4 text-center text-sm text-stone-500">{tela.texto}</p>
        <div className="relative mx-auto mt-6 max-w-5xl">
          <div className="absolute -inset-x-10 -inset-y-8 -z-0 rounded-[3rem] bg-marca/5 blur-3xl" />
          <div className="relative overflow-hidden rounded-2xl bg-white shadow-flutuante ring-1 ring-stone-900/10">
            <div className="flex items-center gap-2 border-b border-stone-100 bg-stone-50 px-4 py-3">
              <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
              <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
              <span className="h-3 w-3 rounded-full bg-[#28c840]" />
              <span className="mx-auto hidden rounded-md bg-white px-10 py-1 text-xs text-stone-400 ring-1 ring-stone-200 sm:block">cardapioonline.online/gestao</span>
            </div>
            <img key={tela.img} src={`/landing/${tela.img}.webp`} alt={tela.titulo} loading="lazy" className="block h-auto w-full animate-[aparecer_.35s_ease-out]" />
          </div>
        </div>

        {/* Celular: cada tela inteira numa moldura de celular */}
        <div className="sem-rolagem -mx-5 mt-20 flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
          {TELAS_CELULAR.map((t, i) => (
            <figure key={t.img} className={`w-56 shrink-0 snap-center lg:w-auto ${i % 2 ? 'lg:translate-y-8' : ''}`}>
              <div className="rounded-[2.2rem] bg-stone-900 p-2 shadow-flutuante ring-1 ring-stone-900/20">
                <div className="relative overflow-hidden rounded-[1.75rem] bg-white">
                  <img src={`/landing/${t.img}.webp`} alt={t.titulo} loading="lazy" className="block aspect-[780/1688] h-auto w-full" />
                </div>
              </div>
              <figcaption className="mt-4 text-center text-sm font-semibold text-stone-700">{t.titulo}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function BotaoWhatsapp() {
  return (
    <a
      href={URL_WHATSAPP}
      target="_blank"
      rel="noopener"
      aria-label="Agendar visita sem compromisso pelo WhatsApp"
      className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-40 flex items-center gap-2.5 rounded-full bg-[#25D366] py-3 pl-3.5 pr-5 font-bold text-white shadow-flutuante transition hover:bg-[#1ebe5b] active:scale-95"
    >
      <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M16.04 3C8.86 3 3.03 8.82 3.03 16c0 2.3.6 4.54 1.74 6.52L3 29l6.65-1.74A12.95 12.95 0 0 0 16.04 29C23.2 29 29 23.18 29 16S23.2 3 16.04 3Zm0 23.64c-1.97 0-3.9-.53-5.58-1.53l-.4-.24-3.95 1.03 1.05-3.85-.26-.4A10.6 10.6 0 0 1 5.4 16c0-5.87 4.77-10.64 10.64-10.64S26.66 10.13 26.66 16 21.9 26.64 16.04 26.64Zm5.84-7.97c-.32-.16-1.89-.93-2.18-1.04-.3-.1-.5-.16-.72.16-.21.32-.83 1.04-1.01 1.25-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.78-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.1-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66 0 1.57 1.14 3.09 1.3 3.3.16.21 2.25 3.43 5.45 4.81.76.33 1.36.53 1.82.67.77.24 1.46.21 2.01.13.61-.09 1.89-.77 2.16-1.52.27-.75.27-1.39.19-1.52-.08-.13-.29-.21-.61-.37Z" />
      </svg>
      <span className="text-sm leading-tight sm:text-base">Agendar visita sem compromisso</span>
    </a>
  );
}

export default function Landing() {
  return (
    <div className="min-h-dvh bg-white">
      <header className="sticky top-0 z-30 border-b border-stone-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Logo />
          <div className="flex items-center gap-2">
            <Link to="/">
              <Botao variante="fantasma">Entrar</Botao>
            </Link>
            <Link to="/cadastro" className="hidden sm:block">
              <Botao>Teste grátis</Botao>
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-gradient-to-b from-marca-clara to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 md:grid-cols-2 md:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-sm font-semibold text-marca shadow-sm ring-1 ring-marca/20">
              <Smartphone className="h-4 w-4" /> Salão, delivery e gestão
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-stone-900 sm:text-5xl">
              O seu restaurante <span className="text-marca">inteiro</span> no celular.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-stone-600">
              Mesa, delivery, cozinha, garçom, caixa, estoque e nota fiscal num só sistema. No celular, tablet ou computador, sem baixar aplicativo.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/cadastro">
                <Botao tamanho="g" largo>
                  Começar grátis
                </Botao>
              </Link>
              <a href="#video">
                <Botao tamanho="g" variante="secundario" largo>
                  Ver como funciona
                </Botao>
              </a>
            </div>
            <p className="mt-3 text-sm text-stone-500">Sem cartão de crédito. Teste o tempo que quiser.</p>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute -inset-6 rounded-[3rem] bg-marca/10 blur-2xl" />
            <img src="/landing/cliente-cardapio.webp" alt="Cardápio no celular" className="relative w-full rounded-[2rem] border-8 border-stone-900 shadow-flutuante" />
          </div>
        </div>
      </section>

      <section id="funcionalidades" className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-center text-3xl font-extrabold tracking-tight">Tudo o que o restaurante precisa</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-stone-600">Do pedido na mesa à nota fiscal, passando pelo delivery: cada parte conversa com as outras.</p>
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {GRUPOS.map(({ icone: IconeGrupo, titulo, sub, itens }) => (
            <div key={titulo} className="cartao p-6">
              <div className="flex items-center gap-3 border-b border-stone-100 pb-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-stone-900 text-white">
                  <IconeGrupo className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold tracking-tight">{titulo}</h3>
                  <p className="text-sm text-stone-500">{sub}</p>
                </div>
              </div>
              <ul className="divide-y divide-dashed divide-stone-200">
                {itens.map(({ icone: Icone, titulo: t, texto }) => (
                  <li key={t} className="flex gap-3 py-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-marca-clara text-marca">
                      <Icone className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="font-bold">{t}</h4>
                      <p className="mt-0.5 text-sm text-stone-600">{texto}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="meu-cardapio" className="bg-amber-50/70 py-16">
        <div className="mx-auto max-w-6xl px-5">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-3 py-1 text-sm font-bold text-stone-900">Novo</span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight">
              Meu Cardápio: seu restaurante no <span className="text-amber-600">app de delivery</span> da região
            </h2>
            <p className="mt-3 text-stone-600">
              Quem usa o Cardápio Online pode aparecer no Meu Cardápio, o app em que o cliente encontra os restaurantes perto dele e pede delivery. O pedido chega no seu painel de Entregas, junto com os outros.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MEU_CARDAPIO.map(({ icone: Icone, titulo, texto }) => (
              <div key={titulo} className="cartao p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-marca-clara text-marca">
                  <Icone className="h-5 w-5" />
                </div>
                <h3 className="mt-3 font-bold">{titulo}</h3>
                <p className="mt-1 text-sm text-stone-600">{texto}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 text-center">
            <a href={URL_MEU_CARDAPIO} target="_blank" rel="noopener">
              <Botao tamanho="g" variante="secundario">
                Conheça o app Meu Cardápio
              </Botao>
            </a>
          </div>
        </div>
      </section>

      <section id="video" className="bg-stone-950 py-16 text-white">
        <div className="mx-auto max-w-4xl px-5">
          <h2 className="text-center text-3xl font-extrabold tracking-tight">Veja funcionando</h2>
          {/* O vídeo sempre cabe inteiro na tela: no máximo 80% da altura visível, sem cortar nem rolar. */}
          <video
            controls
            playsInline
            preload="none"
            poster="/landing/video-capa.jpg"
            className="mx-auto mt-8 block aspect-video w-full max-w-[min(100%,calc(80dvh*16/9))] rounded-2xl bg-black object-contain shadow-flutuante"
          >
            <source src="/landing/video-apresentacao.mp4" type="video/mp4" />
          </video>
        </div>
      </section>

      <TelasDoSistema />

      <section className="mx-auto max-w-6xl px-5 pb-16">
        <h2 className="text-center text-3xl font-extrabold tracking-tight">Comece em 3 passos</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { icone: Utensils, titulo: 'Cadastre o restaurante', texto: 'Aqui no site, em poucos minutos.' },
            { icone: Camera, titulo: 'Monte o cardápio', texto: 'Digite os pratos ou tire uma foto do cardápio impresso.' },
            { icone: QrCode, titulo: 'Imprima os QR Codes', texto: 'E receba pedidos na mesa e no delivery.' },
          ].map(({ icone: Icone, titulo, texto }, i) => (
            <div key={titulo} className="cartao flex gap-4 p-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-900 font-extrabold text-white">{i + 1}</div>
              <div>
                <h3 className="flex items-center gap-2 font-bold">
                  {titulo} <Icone className="h-4 w-4 text-marca" />
                </h3>
                <p className="mt-1 text-sm text-stone-600">{texto}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="px-5 pb-20">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 rounded-3xl bg-marca px-6 py-12 text-center text-white">
          <Users className="h-10 w-10" />
          <h2 className="text-3xl font-extrabold tracking-tight">Pronto para modernizar o atendimento?</h2>
          <p className="max-w-lg text-white/85">Cadastre o restaurante, monte o cardápio e imprima os QR Codes. Em minutos você já está recebendo pedidos.</p>
          <Link to="/cadastro">
            <Botao tamanho="g" variante="secundario" className="text-marca">
              Criar minha conta grátis
            </Botao>
          </Link>
        </div>
      </section>

      <footer className="border-t border-stone-100 pb-24 pt-8 text-center text-sm text-stone-500">© {new Date().getFullYear()} Cardápio Online</footer>
      <BotaoWhatsapp />
    </div>
  );
}
