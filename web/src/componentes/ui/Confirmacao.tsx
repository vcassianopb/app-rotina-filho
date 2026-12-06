import type { ReactNode } from 'react';
import { Botao } from './Botao';
import { Dialogo } from './Dialogo';

type Props = {
  aberto: boolean;
  aoMudar: (aberto: boolean) => void;
  titulo: string;
  mensagem?: ReactNode;
  textoConfirmar?: string;
  textoCancelar?: string;
  variante?: 'primario' | 'perigo';
  carregando?: boolean;
  aoConfirmar: () => void;
};

export function Confirmacao({
  aberto,
  aoMudar,
  titulo,
  mensagem,
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  variante = 'primario',
  carregando = false,
  aoConfirmar,
}: Props) {
  return (
    <Dialogo aberto={aberto} aoMudar={aoMudar} titulo={titulo} descricao={mensagem}>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Botao variante="secundario" onClick={() => aoMudar(false)} disabled={carregando}>
          {textoCancelar}
        </Botao>
        <Botao variante={variante} onClick={aoConfirmar} carregando={carregando} autoFocus>
          {textoConfirmar}
        </Botao>
      </div>
    </Dialogo>
  );
}
