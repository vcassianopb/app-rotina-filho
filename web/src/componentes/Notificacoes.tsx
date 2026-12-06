import { BellRing, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { mensagemDeErro } from '@/lib/erros';
import {
  ativarNotificacoes,
  desativarNotificacoes,
  ehIPhone,
  motivoNotificacoes,
  useNotificacoes,
  type EstadoNotificacoes,
} from '@/lib/notificacoes';
import { Botao } from './ui/Botao';
import { Interruptor } from './ui/Interruptor';

const BLOQUEADO = ehIPhone
  ? 'Estão bloqueadas. Para liberar: Ajustes → Notificações → Rotina.'
  : 'Estão bloqueadas. Para liberar: segure o ícone do app → Informações do app → Notificações.';

const EXPLICACAO: Partial<Record<EstadoNotificacoes, string>> = {
  instalar: 'No iPhone, as notificações funcionam só no app da Tela de Início. Abra o Rotina por lá.',
  bloqueado: BLOQUEADO,
  'sem-suporte': 'Este navegador não recebe notificações.',
};

function useAlternar() {
  const [ocupado, setOcupado] = useState(false);
  async function alternar(ligar: boolean) {
    setOcupado(true);
    try {
      if (ligar) {
        const resultado = await ativarNotificacoes();
        if (resultado === 'ligado') toast.success('Notificações ligadas neste celular');
        else if (resultado === 'bloqueado') toast.info(BLOQUEADO);
      } else {
        await desativarNotificacoes();
        toast.success('Notificações desligadas neste celular');
      }
    } catch (e) {
      toast.error('Não deu para mudar as notificações', { description: mensagemDeErro(e) });
    } finally {
      setOcupado(false);
    }
  }
  return { ocupado, alternar };
}

/** Linha do menu da conta. */
export function OpcaoNotificacoes() {
  const estado = useNotificacoes();
  const { ocupado, alternar } = useAlternar();
  if (estado === 'carregando') return null;

  return (
    <div className="flex flex-col gap-1.5">
      {(estado === 'ligado' || estado === 'desligado') && (
        <Interruptor
          rotulo="Notificações neste celular"
          ligado={estado === 'ligado'}
          aoMudar={(ligar) => void alternar(ligar)}
          desativado={ocupado}
        />
      )}
      <p className="px-1 text-xs text-tinta-suave">
        {EXPLICACAO[estado] ?? 'Avisa quando o outro registrar algo, marcar na agenda ou mandar mensagem.'}
        {estado === 'sem-suporte' && motivoNotificacoes && ` (${motivoNotificacoes})`}
      </p>
    </div>
  );
}

const CHAVE_DISPENSADO = 'aviso-notificacoes-dispensado';

/** Convite no topo da Rotina, enquanto as notificações estiverem desligadas. */
export function ConviteNotificacoes() {
  const estado = useNotificacoes();
  const { ocupado, alternar } = useAlternar();
  const [dispensado, setDispensado] = useState(() => localStorage.getItem(CHAVE_DISPENSADO) === '1');

  if (estado === 'instalar') {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-marca/25 bg-marca-clara px-3.5 py-3">
        <BellRing className="mt-0.5 size-5 shrink-0 text-marca" aria-hidden />
        <p className="text-sm text-tinta-suave">
          <span className="font-semibold text-tinta">Quer notificações?</span> No iPhone elas só funcionam no app da
          Tela de Início: abra o Rotina pelo ícone dele, não pelo Safari.
        </p>
      </div>
    );
  }
  if (estado !== 'desligado' || dispensado) return null;

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-marca/25 bg-marca-clara px-3.5 py-3">
      <BellRing className="mt-0.5 size-5 shrink-0 text-marca" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Receber notificações?</p>
        <p className="mt-0.5 text-sm text-tinta-suave">
          Saiba na hora quando algo for registrado, marcado na agenda ou quando chegar mensagem.
        </p>
        <Botao tamanho="pequeno" className="mt-2.5 rounded-full px-4" carregando={ocupado} onClick={() => void alternar(true)}>
          Ativar
        </Botao>
      </div>
      <button
        type="button"
        aria-label="Agora não"
        onClick={() => {
          localStorage.setItem(CHAVE_DISPENSADO, '1');
          setDispensado(true);
        }}
        className="-mt-1 -mr-1 flex size-8 items-center justify-center rounded-full text-tinta-suave"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
