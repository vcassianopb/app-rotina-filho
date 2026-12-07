import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useAutenticacao } from '@/auth/Autenticacao';
import { Botao } from '@/componentes/ui/Botao';
import { Campo, CampoTexto } from '@/componentes/ui/Campo';
import { Confirmacao } from '@/componentes/ui/Confirmacao';
import { Dialogo } from '@/componentes/ui/Dialogo';
import { Interruptor } from '@/componentes/ui/Interruptor';
import { CHAVES } from '@/lib/consultas';
import { AvisoSoAutor } from '@/paginas/rotina/FormRegistro';
import { hoje, horaCurta } from '@/lib/datas';
import { mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';
import type { Evento } from '@/lib/tipos';

/** null = fechado; { evento: undefined } = novo; { evento } = editar. */
export type AlvoEvento = { evento?: Evento } | null;

export function FormEvento({ alvo, aoFechar }: { alvo: AlvoEvento; aoFechar: () => void }) {
  const { perfil } = useAutenticacao();
  const ultimo = useRef(alvo);
  if (alvo) ultimo.current = alvo;
  const atual = alvo ?? ultimo.current;
  // Compromisso do outro abre só para consulta
  const somenteLeitura = Boolean(atual?.evento && atual.evento.criado_por !== perfil?.id);

  return (
    <Dialogo
      aberto={alvo !== null}
      aoMudar={(a) => !a && aoFechar()}
      titulo={somenteLeitura ? 'Compromisso' : atual?.evento ? 'Editar compromisso' : 'Novo compromisso'}
      icone={
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-agenda-clara text-agenda">
          <CalendarDays className="size-5" aria-hidden />
        </span>
      }
    >
      {atual && (
        <Formulario
          key={atual.evento?.id ?? 'novo'}
          evento={atual.evento}
          aoFechar={aoFechar}
          somenteLeitura={somenteLeitura}
        />
      )}
    </Dialogo>
  );
}

function Formulario({
  evento,
  aoFechar,
  somenteLeitura,
}: {
  evento?: Evento;
  aoFechar: () => void;
  somenteLeitura: boolean;
}) {
  const queryClient = useQueryClient();
  const [titulo, setTitulo] = useState(evento?.titulo ?? '');
  const [data, setData] = useState(evento?.data ?? hoje());
  const [diaTodo, setDiaTodo] = useState(evento ? !evento.hora : false);
  const [hora, setHora] = useState(horaCurta(evento?.hora ?? null) || '09:00');
  const [observacao, setObservacao] = useState(evento?.observacao ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);

  const atualizarLista = () => queryClient.invalidateQueries({ queryKey: CHAVES.eventos });

  const salvar = useMutation({
    mutationFn: async () => {
      const dados = {
        titulo: titulo.trim(),
        data,
        hora: diaTodo ? null : hora,
        observacao: observacao.trim() || null,
      };
      const { error } = evento
        ? await supabase.from('eventos').update(dados).eq('id', evento.id)
        : await supabase.from('eventos').insert(dados);
      if (error) throw error;
    },
    onSuccess: () => {
      navigator.vibrate?.(12);
      toast.success(evento ? 'Compromisso alterado' : 'Compromisso na agenda');
      void atualizarLista();
      aoFechar();
    },
    onError: (e) => setErro(mensagemDeErro(e)),
  });

  const excluir = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('eventos').delete().eq('id', evento!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Compromisso excluído');
      void atualizarLista();
      setConfirmarExclusao(false);
      aoFechar();
    },
    onError: (e) => {
      setConfirmarExclusao(false);
      setErro(mensagemDeErro(e));
    },
  });

  const podeSalvar = Boolean(titulo.trim() && data && (diaTodo || hora));

  function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (podeSalvar) salvar.mutate();
  }

  return (
    <form onSubmit={enviar} className="mt-5 flex flex-col gap-4" noValidate>
      <fieldset disabled={somenteLeitura} className="flex min-w-0 flex-col gap-4">
        <Campo
          rotulo="O quê?"
          placeholder="Ex.: consulta no pediatra, vacina"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          maxLength={120}
          enterKeyHint="done"
        />
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Dia" type="date" value={data} onChange={(e) => setData(e.target.value)} />
          {!diaTodo && <Campo rotulo="Hora" type="time" value={hora} onChange={(e) => setHora(e.target.value)} />}
        </div>
        <Interruptor rotulo="Dia todo (sem hora)" ligado={diaTodo} aoMudar={setDiaTodo} />
        <CampoTexto
          rotulo="Observação (opcional)"
          placeholder="Ex.: levar a caderneta de vacinação"
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
          maxLength={500}
          rows={2}
        />
      </fieldset>

      {somenteLeitura && evento && <AvisoSoAutor idAutor={evento.criado_por} oQue="marcou" />}

      {erro && (
        <p role="alert" className="rounded-xl bg-perigo-clara px-3.5 py-2.5 text-sm text-perigo">
          {erro}
        </p>
      )}

      {!somenteLeitura && (
        <Botao type="submit" tamanho="grande" carregando={salvar.isPending} disabled={!podeSalvar} className="mt-1">
          {evento ? 'Salvar alteração' : 'Colocar na agenda'}
        </Botao>
      )}

      {evento && !somenteLeitura && (
        <Botao variante="perigoSuave" onClick={() => setConfirmarExclusao(true)}>
          <Trash2 className="size-4" aria-hidden />
          Excluir compromisso
        </Botao>
      )}

      <Confirmacao
        aberto={confirmarExclusao}
        aoMudar={setConfirmarExclusao}
        titulo="Excluir este compromisso?"
        mensagem="Ele some da agenda dos dois celulares."
        textoConfirmar="Excluir"
        variante="perigo"
        carregando={excluir.isPending}
        aoConfirmar={() => excluir.mutate()}
      />
    </form>
  );
}
