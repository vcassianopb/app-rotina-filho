import type { Database } from './database.types';

type Tabelas = Database['public']['Tables'];

export type Perfil = Tabelas['perfis']['Row'];
export type Registro = Tabelas['registros']['Row'];
export type Evento = Tabelas['eventos']['Row'];
export type Mensagem = Tabelas['mensagens']['Row'];

export type TipoRegistro = Database['public']['Enums']['tipo_registro'];
export type Quantidade = Database['public']['Enums']['quantidade_refeicao'];

export const ROTULO_TIPO: Record<TipoRegistro, string> = {
  REFEICAO: 'Refeição',
  SONO: 'Sono',
  ATIVIDADE: 'Atividade',
};

export const ROTULO_QUANTIDADE: Record<Quantidade, string> = {
  POUCO: 'Comeu pouco',
  REGULAR: 'Comeu bem',
  MUITO: 'Comeu muito',
};

export const ROTULO_QUANTIDADE_CURTO: Record<Quantidade, string> = {
  POUCO: 'Pouco',
  REGULAR: 'Bem',
  MUITO: 'Muito',
};

/** Sugestões do campo "Tipo de sono". */
export const TIPOS_SONO = ['Soneca', 'Sono da noite'] as const;
