import { CalendarDays, House, MessageCircle, type LucideIcon } from 'lucide-react';

export type ItemNavegacao = {
  para: string;
  rotulo: string;
  icone: LucideIcon;
};

export const NAVEGACAO: ItemNavegacao[] = [
  { para: '/rotina', rotulo: 'Rotina', icone: House },
  { para: '/agenda', rotulo: 'Agenda', icone: CalendarDays },
  { para: '/chat', rotulo: 'Conversa', icone: MessageCircle },
];
