/**
 * Datas e horas no fuso do celular.
 * Um "Dia" é o texto 'AAAA-MM-DD' do calendário local.
 */
export type Dia = string;

const MINUTO = 60_000;
const dois = (n: number) => String(n).padStart(2, '0');

export function diaDe(data: Date | string): Dia {
  const d = new Date(data);
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

export function hoje(agora: Date = new Date()): Dia {
  return diaDe(agora);
}

/** Meia-noite (local) do dia. */
export function inicioDoDia(dia: Dia): Date {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d);
}

export function somarDias(dia: Dia, n: number): Dia {
  const d = inicioDoDia(dia);
  d.setDate(d.getDate() + n);
  return diaDe(d);
}

/** "14:05" */
export function horaDe(data: Date | string): string {
  const d = new Date(data);
  return `${dois(d.getHours())}:${dois(d.getMinutes())}`;
}

/** Hora do banco ("14:05:00") para o campo de hora ("14:05"). */
export function horaCurta(hora: string | null): string {
  return hora ? hora.slice(0, 5) : '';
}

/** Dia + "HH:MM" → data local. */
export function combinar(dia: Dia, hora: string): Date {
  const d = inicioDoDia(dia);
  const [h, m] = hora.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
}

/**
 * Monta início e fim de um registro a partir das horas digitadas.
 * - Se o dia é hoje e a hora ainda não chegou, foi ontem
 *   (ex.: às 7h registrar "dormiu 21:00" = ontem às 21h).
 * - Se acordou num horário "antes" de dormir, acordou no dia seguinte.
 */
export function montarPeriodo({
  dia,
  horaInicio,
  horaFim,
  agora = new Date(),
}: {
  dia: Dia;
  horaInicio: string;
  horaFim?: string | null;
  agora?: Date;
}): { inicio: Date; fim: Date | null } {
  let inicio = combinar(dia, horaInicio);
  if (dia === hoje(agora) && inicio.getTime() > agora.getTime() + 5 * MINUTO) {
    inicio = combinar(somarDias(dia, -1), horaInicio);
  }

  let fim: Date | null = null;
  if (horaFim) {
    fim = combinar(diaDe(inicio), horaFim);
    if (fim.getTime() <= inicio.getTime()) fim = combinar(somarDias(diaDe(inicio), 1), horaFim);
  }
  return { inicio, fim };
}

/** "14:05", "ontem 21:00", "amanhã 06:30" ou "04/12 21:00", conforme o dia de referência. */
export function horaRelativa(data: Date | string, referencia: Dia): string {
  const dia = diaDe(data);
  const hora = horaDe(data);
  if (dia === referencia) return hora;
  if (dia === somarDias(referencia, -1)) return `ontem ${hora}`;
  if (dia === somarDias(referencia, 1)) return `amanhã ${hora}`;
  const [, m, d] = dia.split('-');
  return `${d}/${m} ${hora}`;
}

export function minutosEntre(de: Date | string, ate: Date | string): number {
  return Math.round((new Date(ate).getTime() - new Date(de).getTime()) / MINUTO);
}

/** 45 → "45min", 120 → "2h", 570 → "9h 30min" */
export function duracao(minutos: number): string {
  const total = Math.max(0, Math.round(minutos));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

/** Versão curta para espaços pequenos: 45 → "45min", 391 → "6h31" */
export function duracaoCurta(minutos: number): string {
  const total = Math.max(0, Math.round(minutos));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
}

/** "agora", "há 12min", "há 2h 10min", "há mais de 1 dia" */
export function haQuanto(desde: Date | string, agora: Date = new Date()): string {
  const min = minutosEntre(desde, agora);
  if (min < 1) return 'agora';
  if (min >= 24 * 60) return 'há mais de 1 dia';
  return `há ${duracao(min)}`;
}

const FORMATO_LONGO = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const FORMATO_CURTO = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Sábado, 6 de dezembro" */
export function dataLonga(dia: Dia): string {
  return maiuscula(FORMATO_LONGO.format(inicioDoDia(dia)));
}

/** "Sáb., 6 de dez." */
export function dataCurta(dia: Dia): string {
  return maiuscula(FORMATO_CURTO.format(inicioDoDia(dia)));
}

/** "Hoje", "Ontem", "Amanhã" ou a data por extenso. */
export function rotuloDia(dia: Dia, referencia: Dia = hoje()): string {
  if (dia === referencia) return 'Hoje';
  if (dia === somarDias(referencia, -1)) return 'Ontem';
  if (dia === somarDias(referencia, 1)) return 'Amanhã';
  return dataLonga(dia);
}
