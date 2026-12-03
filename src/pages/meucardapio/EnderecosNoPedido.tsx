import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cx } from '../../components/ui';
import { apiCliente, sessaoCliente } from '../../lib/api';
import { telefone } from '../../lib/formato';
import type { ContaCliente, EnderecoSalvo } from '../../lib/tipos';
import { caminhos } from '../../lib/vitrine';

type CamposEndereco = Pick<EnderecoSalvo, 'endereco' | 'complemento' | 'bairro' | 'referencia'> & { latitude?: number | null; longitude?: number | null };

const igual = (a: string) => a.trim().toLowerCase();
const jaSalvo = (lista: EnderecoSalvo[], d: CamposEndereco) => lista.some((e) => igual(e.endereco) === igual(d.endereco) && igual(e.complemento) === igual(d.complemento));

/** No checkout do Meu Cardápio: conta logada, preenchimento dos dados e "salvar este endereço". */
export function useContaNoPedido<T extends CamposEndereco & { nome: string; telefone: string }>(ativo: boolean, setDados: (f: (d: T) => T) => void) {
  const [conta, setConta] = useState<ContaCliente | null>(null);
  const [salvar, setSalvar] = useState(true);
  useEffect(() => {
    if (!ativo || !sessaoCliente.ler()) return;
    apiCliente
      .get<ContaCliente>('/conta')
      .then((c) => {
        setConta(c);
        const e = c.enderecos[0];
        setDados((d) => ({
          ...d,
          nome: d.nome || c.cliente.nome,
          telefone: d.telefone || telefone(c.cliente.telefone),
          ...(!d.endereco && e ? campos(e) : {}),
        }));
      })
      .catch(() => {});
  }, [ativo, setDados]);

  const guardarSeMarcado = async (d: CamposEndereco) => {
    if (!conta || !salvar || jaSalvo(conta.enderecos, d)) return;
    // o pedido já foi feito: falhar em guardar o endereço não pode atrapalhar
    await apiCliente.post('/conta/enderecos', { ...campos(d), apelido: '' }).catch(() => {});
  };
  return { conta, salvar, setSalvar, guardarSeMarcado };
}

function campos(e: CamposEndereco) {
  return { endereco: e.endereco, complemento: e.complemento, bairro: e.bairro, referencia: e.referencia, latitude: e.latitude ?? null, longitude: e.longitude ?? null };
}

export function EnderecosNoPedido({
  conta: { conta, salvar, setSalvar },
  dados,
  aoEscolher,
}: {
  conta: ReturnType<typeof useContaNoPedido>;
  dados: CamposEndereco;
  aoEscolher: (e: ReturnType<typeof campos>) => void;
}) {
  if (!conta)
    return sessaoCliente.ler() ? null : (
      <p className="text-sm text-stone-600">
        <Link to={caminhos.conta} className="font-semibold text-marca underline">
          Entre ou crie sua conta
        </Link>{' '}
        para guardar seus endereços. É opcional.
      </p>
    );
  return (
    <div className="space-y-2">
      {conta.enderecos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {conta.enderecos.map((e) => {
            const ativo = igual(e.endereco) === igual(dados.endereco) && igual(e.complemento) === igual(dados.complemento);
            return (
              <button
                key={e.id}
                type="button"
                aria-pressed={ativo}
                onClick={() => aoEscolher(campos(e))}
                className={cx('max-w-full truncate rounded-xl border px-3 py-2 text-sm font-semibold', ativo ? 'border-marca bg-marca-clara text-marca-escura' : 'border-stone-200')}
              >
                {e.apelido || e.endereco}
              </button>
            );
          })}
        </div>
      )}
      {dados.endereco.trim().length >= 5 && !jaSalvo(conta.enderecos, dados) && (
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--marca))]" checked={salvar} onChange={(e) => setSalvar(e.target.checked)} />
          Salvar este endereço na minha conta
        </label>
      )}
    </div>
  );
}
