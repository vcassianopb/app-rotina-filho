import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Lock, Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useAutenticacao } from '@/auth/Autenticacao';
import { Botao } from '@/componentes/ui/Botao';
import { Campo } from '@/componentes/ui/Campo';
import { Confirmacao } from '@/componentes/ui/Confirmacao';
import { Dialogo } from '@/componentes/ui/Dialogo';
import { Interruptor } from '@/componentes/ui/Interruptor';
import { Segmentado } from '@/componentes/ui/Segmentado';
import { diaDe, duracao, hoje, horaDe, horaRelativa, minutosEntre, montarPeriodo, type Dia } from '@/lib/datas';
import { usePerfis } from '@/lib/consultas';
import { mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';
import { TIPOS_SONO, type Quantidade, type Registro, type TipoRegistro } from '@/lib/tipos';
import { CATEGORIA, IconeCategoria } from './categorias';

export type AlvoRegistro = { tipo: TipoRegistro; registro?: Registro };

type Props = {
  alvo: AlvoRegistro | null;
  /** Dia que está na tela (para registros novos). */
  dia: Dia;
  aoFechar: () => void;
};

/**
 * Painel para criar ou editar uma refeição, um sono ou uma atividade.
 * Registro do outro abre só para consulta: só quem criou altera ou exclui.
 */
export function FormRegistro({ alvo, dia, aoFechar }: Props) {
  const { perfil } = useAutenticacao();
  // Mantém o conteúdo enquanto o painel desce ao fechar.
  const ultimo = useRef(alvo);
  if (alvo) ultimo.current = alvo;
  const atual = alvo ?? ultimo.current;
  const nova = atual?.tipo === 'SONO' ? 'Novo' : 'Nova';
  const somenteLeitura = Boolean(atual?.registro && atual.registro.criado_por !== perfil?.id);
  const titulo = !atual
    ? ''
    : somenteLeitura
      ? CATEGORIA[atual.tipo].texto
      : `${atual.registro ? 'Editar' : nova} ${CATEGORIA[atual.tipo].texto.toLowerCase()}`;

  return (
    <Dialogo
      aberto={alvo !== null}
      aoMudar={(a) => !a && aoFechar()}
      titulo={titulo}
      icone={atual && <IconeCategoria tipo={atual.tipo} />}
    >
      {/* key: cada abertura começa com o formulário limpo */}
      {atual && (
        <Formulario
          key={atual.registro?.id ?? `novo-${atual.tipo}`}
          alvo={atual}
          dia={dia}
          aoFechar={aoFechar}
          somenteLeitura={somenteLeitura}
        />
      )}
    </Dialogo>
  );
}

const QUANTIDADES: { valor: Quantidade; texto: string }[] = [
  { valor: 'POUCO', texto: 'Pouco' },
  { valor: 'REGULAR', texto: 'Bem' },
  { valor: 'MUITO', texto: 'Muito' },
];

function Formulario({
  alvo,
  dia,
  aoFechar,
  somenteLeitura,
}: {
  alvo: AlvoRegistro;
  dia: Dia;
  aoFechar: () => void;
  somenteLeitura: boolean;
}) {
  const { tipo, registro } = alvo;
  const queryClient = useQueryClient();
  const agora = new Date();
  const ehHoje = dia === hoje(agora);
  const horaPadrao = ehHoje ? horaDe(agora) : '12:00';

  const [descricao, setDescricao] = useState(registro?.descricao ?? (tipo === 'SONO' ? TIPOS_SONO[0] : ''));
  const [quantidade, setQuantidade] = useState<Quantidade>(registro?.quantidade ?? 'REGULAR');
  const [horaInicio, setHoraInicio] = useState(registro ? horaDe(registro.inicio) : horaPadrao);
  const [horaFim, setHoraFim] = useState(registro?.fim ? horaDe(registro.fim) : '');
  // Sono novo de hoje começa "dormindo agora"; o fim se coloca depois, editando.
  const [dormindo, setDormindo] = useState(registro ? !registro.fim : ehHoje);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);

  const diaBase = registro ? diaDe(registro.inicio) : dia;
  const periodo = horaInicio
    ? montarPeriodo({ dia: diaBase, horaInicio, horaFim: tipo === 'SONO' && !dormindo ? horaFim : null, agora })
    : null;

  const atualizarLista = () => queryClient.invalidateQueries({ queryKey: ['registros'] });

  const salvar = useMutation({
    mutationFn: async () => {
      if (!periodo) throw new Error('Informe a hora.');
      const dados = {
        tipo,
        descricao: descricao.trim() || null,
        quantidade: tipo === 'REFEICAO' ? quantidade : null,
        inicio: periodo.inicio.toISOString(),
        fim: periodo.fim?.toISOString() ?? null,
      };
      const { error } = registro
        ? await supabase.from('registros').update(dados).eq('id', registro.id)
        : await supabase.from('registros').insert(dados);
      if (error) throw error;
    },
    onSuccess: () => {
      navigator.vibrate?.(12);
      toast.success(registro ? 'Alteração salva' : `${CATEGORIA[tipo].texto} registrad${tipo === 'SONO' ? 'o' : 'a'}`);
      void atualizarLista();
      aoFechar();
    },
    onError: (e) => setErro(mensagemDeErro(e)),
  });

  const excluir = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('registros').delete().eq('id', registro!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Registro excluído');
      void atualizarLista();
      setConfirmarExclusao(false);
      aoFechar();
    },
    onError: (e) => {
      setConfirmarExclusao(false);
      setErro(mensagemDeErro(e));
    },
  });

  const faltaDescricao = tipo === 'ATIVIDADE' && !descricao.trim();
  const faltaFim = tipo === 'SONO' && !dormindo && !horaFim;
  const podeSalvar = Boolean(horaInicio) && !faltaDescricao && !faltaFim;

  function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (podeSalvar) salvar.mutate();
  }

  return (
    <form onSubmit={enviar} className="mt-5 flex flex-col gap-4" noValidate>
      <fieldset disabled={somenteLeitura} className="flex min-w-0 flex-col gap-4">
        {tipo === 'REFEICAO' && (
          <>
            <Campo
              rotulo="O que comeu?"
              placeholder="Ex.: papinha de legumes"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              maxLength={200}
              enterKeyHint="done"
            />
            <Segmentado
              rotulo="Quanto comeu"
              opcoes={QUANTIDADES}
              valor={quantidade}
              aoMudar={setQuantidade}
              corAtiva="bg-refeicao text-white shadow-sm"
            />
            <Campo rotulo="Hora" type="time" value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} />
          </>
        )}

        {tipo === 'SONO' && (
          <>
            <Segmentado
              rotulo="Tipo"
              opcoes={TIPOS_SONO.map((t) => ({ valor: t, texto: t }))}
              valor={(TIPOS_SONO as readonly string[]).includes(descricao) ? descricao : TIPOS_SONO[0]}
              aoMudar={setDescricao}
              corAtiva="bg-sono text-white shadow-sm"
            />
            <Interruptor rotulo="Ainda está dormindo" ligado={dormindo} aoMudar={setDormindo} />
            <div className="grid grid-cols-2 gap-3">
              <Campo rotulo="Dormiu" type="time" value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} />
              {!dormindo && (
                <Campo rotulo="Acordou" type="time" value={horaFim} onChange={(e) => setHoraFim(e.target.value)} />
              )}
            </div>
            {periodo && (dormindo || periodo.fim) && (
              <p className="rounded-xl bg-sono-clara px-3.5 py-2.5 text-sm text-sono">
                {periodo.fim
                  ? `${capitalizar(horaRelativa(periodo.inicio, hoje(agora)))} → ${horaRelativa(periodo.fim, hoje(agora))} · ${duracao(minutosEntre(periodo.inicio, periodo.fim))}`
                  : `Dormindo desde ${horaRelativa(periodo.inicio, hoje(agora))}`}
              </p>
            )}
          </>
        )}

        {tipo === 'ATIVIDADE' && (
          <>
            <Campo
              rotulo="O que fez?"
              placeholder="Ex.: banho, parquinho, remédio"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              maxLength={200}
              enterKeyHint="done"
            />
            <Campo rotulo="Hora" type="time" value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} />
          </>
        )}

        {!somenteLeitura && periodo && tipo !== 'SONO' && diaDe(periodo.inicio) !== diaBase && (
          <p className="text-sm text-tinta-suave">Esse horário ainda não chegou hoje: vai ficar como de ontem.</p>
        )}
      </fieldset>

      {somenteLeitura && registro && <AvisoSoAutor idAutor={registro.criado_por} />}

      {erro && (
        <p role="alert" className="rounded-xl bg-perigo-clara px-3.5 py-2.5 text-sm text-perigo">
          {erro}
        </p>
      )}

      {!somenteLeitura && (
        <Botao type="submit" tamanho="grande" carregando={salvar.isPending} disabled={!podeSalvar} className="mt-1">
          {registro ? 'Salvar alteração' : 'Registrar'}
        </Botao>
      )}

      {registro && !somenteLeitura && (
        <Botao variante="perigoSuave" onClick={() => setConfirmarExclusao(true)}>
          <Trash2 className="size-4" aria-hidden />
          Excluir registro
        </Botao>
      )}

      <Confirmacao
        aberto={confirmarExclusao}
        aoMudar={setConfirmarExclusao}
        titulo="Excluir este registro?"
        mensagem="Ele some dos dois celulares."
        textoConfirmar="Excluir"
        variante="perigo"
        carregando={excluir.isPending}
        aoConfirmar={() => excluir.mutate()}
      />
    </form>
  );
}

const capitalizar = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Registrado pelo Pai. Só quem registrou pode alterar ou excluir." */
export function AvisoSoAutor({ idAutor, oQue = 'registrou' }: { idAutor: string | null; oQue?: string }) {
  const perfis = usePerfis();
  const nome = idAutor ? perfis.data?.get(idAutor)?.nome : undefined;
  return (
    <p className="flex items-start gap-2.5 rounded-xl bg-fundo px-3.5 py-3 text-sm text-tinta-suave">
      <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>
        {nome ? (
          <>
            Feito por <strong className="text-tinta">{nome}</strong>.{' '}
          </>
        ) : null}
        Só quem {oQue} pode alterar ou excluir.
      </span>
    </p>
  );
}
