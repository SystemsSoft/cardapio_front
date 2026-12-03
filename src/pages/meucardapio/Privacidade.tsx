import { ArrowLeft } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { aplicarMarca } from '../../lib/marca';
import { caminhos } from '../../lib/vitrine';

interface Responsavel {
  nome: string;
  documento: string;
  cidade: string;
  email: string;
}

/* Atenção: este texto descreve o que o app faz. Mudou o que é coletado, guardado ou enviado a terceiros,
   atualize aqui e a data. */
const ATUALIZADO_EM = '3 de dezembro de 2026';

/** Aviso de privacidade (LGPD) do Meu Cardápio. */
export default function Privacidade() {
  const [r, setR] = useState<Responsavel | null>(null);
  useEffect(() => {
    aplicarMarca(null);
    document.title = 'Privacidade · Meu Cardápio';
    api.get<Responsavel>('/privacidade/responsavel').then(setR).catch(() => {});
  }, []);
  const email = r ? (
    <a href={`mailto:${r.email}`} className="font-semibold text-marca underline">
      {r.email}
    </a>
  ) : (
    'o e-mail de contato'
  );

  return (
    <div className="mx-auto min-h-dvh max-w-2xl px-4 pb-16">
      <header className="flex items-center gap-3 py-4">
        <Link to={caminhos.inicio} className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-cartao" aria-label="Voltar aos restaurantes">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-lg font-extrabold">Aviso de privacidade</h1>
      </header>

      <article className="cartao space-y-5 p-5 text-sm leading-relaxed text-stone-700">
        <p className="text-stone-500">Atualizado em {ATUALIZADO_EM}.</p>
        <p>Este aviso explica quais dados o Meu Cardápio usa, para quê e quais são os seus direitos, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).</p>

        <Secao titulo="Quem é responsável">
          <p>
            {r ? (
              <>
                O Meu Cardápio é operado por <b>{r.nome}</b>, CNPJ/CPF {r.documento}, de {r.cidade}.
              </>
            ) : (
              'O Meu Cardápio é operado pela empresa responsável pelo Cardápio Online.'
            )}{' '}
            Contato para assuntos de privacidade: {email}.
          </p>
          <p>O restaurante em que você pede recebe os dados do pedido e é responsável pelo uso que faz deles.</p>
        </Secao>

        <Secao titulo="Quais dados usamos">
          <Lista>
            <li><b>Ao pedir:</b> nome, telefone, endereço (rua, número, complemento, bairro e referência), localização no mapa se você marcar, itens, observações e forma de pagamento. O pagamento é feito na entrega: o app não pede dados de cartão.</li>
            <li><b>Se criar uma conta (opcional):</b> nome, celular, senha (guardada apenas de forma cifrada, irreversível) e os endereços que você salvar.</li>
            <li><b>Se ligar os avisos:</b> o endereço de notificação criado pelo seu navegador, ligado àquele pedido.</li>
            <li><b>Se avaliar:</b> a nota e o comentário, ligados ao pedido.</li>
            <li><b>Registros de acesso:</b> endereço IP, data, hora e páginas acessadas.</li>
          </Lista>
        </Secao>

        <Secao titulo="Para que usamos e com qual base legal">
          <Lista>
            <li>Fazer, entregar e acompanhar o pedido, e manter a sua conta: execução do serviço que você pede.</li>
            <li>Localização e notificações: o seu consentimento, dado quando o navegador pergunta. Você pode negar ou retirar nas configurações do navegador.</li>
            <li>Segurança, correção de falhas e obrigações legais: interesse legítimo e cumprimento da lei.</li>
          </Lista>
          <p>Não vendemos seus dados, não mostramos publicidade e não usamos ferramentas de análise de audiência.</p>
        </Secao>

        <Secao titulo="Quem recebe">
          <Lista>
            <li><b>O restaurante do pedido:</b> recebe os dados do pedido e pode ligar ou mandar mensagem sobre ele. Também vê a sua avaliação e o comentário, com o nome usado no pedido. O público vê só a nota média e a quantidade de avaliações.</li>
            <li><b>Amazon Web Services:</b> hospeda o sistema em servidores nos Estados Unidos.</li>
            <li><b>OpenStreetMap:</b> quando um mapa aparece na tela, ou quando você usa a localização ou procura um endereço no mapa, o seu aparelho envia a ele o seu IP e a região, o ponto ou o endereço consultado.</li>
            <li><b>Google Fonts:</b> fornece a fonte das letras e recebe o seu IP.</li>
            <li><b>Serviço de notificações do navegador</b> (Google, Apple, Mozilla ou Microsoft): entrega os avisos do pedido, com o conteúdo cifrado.</li>
          </Lista>
          <p>O botão “Perto de mim” calcula as distâncias no próprio aparelho: a sua posição não é enviada ao nosso servidor.</p>
        </Secao>

        <Secao titulo="O que fica no seu aparelho">
          <p>
            Para facilitar o próximo pedido, o navegador guarda a sacola, os últimos dados de entrega, a lista de pedidos e, se você entrar, a sessão da conta (que vence após 90 dias sem uso). Isso vale mesmo sem conta, e sair da conta não apaga os
            dados de entrega nem a lista de pedidos. Para apagar, limpe os dados deste site no navegador. Em aparelho compartilhado, faça isso depois de pedir.
          </p>
        </Secao>

        <Secao titulo="Por quanto tempo guardamos">
          <Lista>
            <li>Conta e endereços: até você excluir a conta.</li>
            <li>Pedidos, avisos ligados a eles e avaliações: ficam no histórico do restaurante enquanto forem necessários para o negócio e para obrigações legais, mesmo que você exclua a conta.</li>
            <li>Cópias de segurança podem manter os dados por um período depois da exclusão.</li>
          </Lista>
        </Secao>

        <Secao titulo="Seus direitos">
          <p>
            Você pode pedir a confirmação e o acesso aos seus dados, a correção, a anonimização, o bloqueio ou a eliminação, a portabilidade, informações sobre com quem foram compartilhados, e pode retirar o consentimento ou se opor a um uso.
          </p>
          <p>
            A conta e os endereços você mesmo corrige ou apaga em{' '}
            <Link to={caminhos.conta} className="font-semibold text-marca underline">
              Minha conta
            </Link>
            . Para o restante, escreva para {email} ou fale com o restaurante. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
          </p>
        </Secao>

        <Secao titulo="Mudanças">
          <p>Se este aviso mudar, a nova versão aparece nesta página com a data atualizada.</p>
        </Secao>
      </article>
    </div>
  );
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-bold text-stone-900">{titulo}</h2>
      {children}
    </section>
  );
}

function Lista({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-1 pl-5">{children}</ul>;
}
