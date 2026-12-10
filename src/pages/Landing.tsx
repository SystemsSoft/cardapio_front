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

const TELAS = [
  { img: 'cliente-cardapio', titulo: 'Cardápio no celular do cliente' },
  { img: 'gestao-mesas', titulo: 'Mapa de mesas' },
  { img: 'gestao-pedidos', titulo: 'Pedidos da cozinha' },
  { img: 'garcom', titulo: 'App do garçom' },
  { img: 'cliente-delivery', titulo: 'Cliente acompanhando o delivery' },
  { img: 'gestao-dashboard', titulo: 'Dashboard' },
  { img: 'gestao-estoque', titulo: 'Estoque' },
  { img: 'cliente-conta', titulo: 'Conta da mesa' },
];

const URL_MEU_CARDAPIO = 'https://meucardapio.cardapioonline.online';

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

      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-center text-3xl font-extrabold tracking-tight">Feito para o celular e para o computador</h2>
        <div className="sem-rolagem mt-10 flex snap-x gap-5 overflow-x-auto pb-4">
          {TELAS.map((t) => (
            <figure key={t.img} className="w-64 shrink-0 snap-center">
              <img src={`/landing/${t.img}.webp`} alt={t.titulo} loading="lazy" className="aspect-[9/16] w-full rounded-2xl border border-stone-200 object-cover object-top shadow-cartao" />
              <figcaption className="mt-2 text-center text-sm font-medium text-stone-600">{t.titulo}</figcaption>
            </figure>
          ))}
        </div>
      </section>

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

      <footer className="border-t border-stone-100 py-8 text-center text-sm text-stone-500">© {new Date().getFullYear()} Cardápio Online</footer>
    </div>
  );
}
