import { describe, expect, it } from 'vitest';
import { duracao, duracaoCurta, haQuanto, horaRelativa, montarPeriodo, rotuloDia, somarDias } from './datas';
import { registrosDoDia, resumirDia } from './resumo';

// Os testes rodam com TZ=America/Fortaleza (UTC-3), o fuso de Natal.
const agora = new Date('2026-12-06T07:00:00-03:00');

describe('montarPeriodo', () => {
  it('refeição de hoje no horário digitado', () => {
    const { inicio, fim } = montarPeriodo({ dia: '2026-12-06', horaInicio: '06:40', agora });
    expect(inicio.toISOString()).toBe('2026-12-06T09:40:00.000Z');
    expect(fim).toBeNull();
  });

  it('às 7h, "dormiu 21:00, acordou 06:30" é a noite de ontem para hoje', () => {
    const { inicio, fim } = montarPeriodo({ dia: '2026-12-06', horaInicio: '21:00', horaFim: '06:30', agora });
    expect(inicio.toISOString()).toBe('2026-12-06T00:00:00.000Z'); // 05/12 21:00 em Natal
    expect(fim?.toISOString()).toBe('2026-12-06T09:30:00.000Z'); // 06/12 06:30
  });

  it('num dia passado não volta um dia; acordar "antes" de dormir vira o dia seguinte', () => {
    const { inicio, fim } = montarPeriodo({ dia: '2026-12-04', horaInicio: '20:30', horaFim: '05:00', agora });
    expect(inicio.toISOString()).toBe('2026-12-04T23:30:00.000Z');
    expect(fim?.toISOString()).toBe('2026-12-05T08:00:00.000Z');
  });

  it('tolera 5 minutos no futuro (relógios diferentes)', () => {
    const { inicio } = montarPeriodo({ dia: '2026-12-06', horaInicio: '07:04', agora });
    expect(inicio.toISOString()).toBe('2026-12-06T10:04:00.000Z');
  });
});

describe('textos', () => {
  it('duracao', () => {
    expect(duracao(45)).toBe('45min');
    expect(duracao(120)).toBe('2h');
    expect(duracao(570)).toBe('9h 30min');
    expect(duracao(-3)).toBe('0min');
    expect(duracaoCurta(391)).toBe('6h31');
    expect(duracaoCurta(365)).toBe('6h05');
    expect(duracaoCurta(120)).toBe('2h');
  });

  it('haQuanto', () => {
    expect(haQuanto('2026-12-06T06:59:40-03:00', agora)).toBe('agora');
    expect(haQuanto('2026-12-06T06:48:00-03:00', agora)).toBe('há 12min');
    expect(haQuanto('2026-12-06T04:50:00-03:00', agora)).toBe('há 2h 10min');
    expect(haQuanto('2026-12-04T04:50:00-03:00', agora)).toBe('há mais de 1 dia');
  });

  it('horaRelativa', () => {
    expect(horaRelativa('2026-12-06T06:30:00-03:00', '2026-12-06')).toBe('06:30');
    expect(horaRelativa('2026-12-05T21:00:00-03:00', '2026-12-06')).toBe('ontem 21:00');
    expect(horaRelativa('2026-12-07T06:00:00-03:00', '2026-12-06')).toBe('amanhã 06:00');
    expect(horaRelativa('2026-12-01T09:15:00-03:00', '2026-12-06')).toBe('01/12 09:15');
  });

  it('rotuloDia', () => {
    expect(rotuloDia('2026-12-06', '2026-12-06')).toBe('Hoje');
    expect(rotuloDia('2026-12-05', '2026-12-06')).toBe('Ontem');
    expect(rotuloDia('2026-12-07', '2026-12-06')).toBe('Amanhã');
    expect(rotuloDia('2026-12-25', '2026-12-06')).toBe('Sexta-feira, 25 de dezembro');
  });

  it('somarDias atravessa mês e ano', () => {
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('resumo do dia', () => {
  const R = (tipo: 'REFEICAO' | 'SONO' | 'ATIVIDADE', inicio: string, fim: string | null = null) => ({
    tipo,
    inicio: `${inicio}-03:00`,
    fim: fim && `${fim}-03:00`,
  });

  const registros = [
    R('SONO', '2026-12-05T21:00:00', '2026-12-06T06:30:00'), // noite anterior
    R('SONO', '2026-12-05T13:00:00', '2026-12-05T14:00:00'), // soneca de ontem
    R('REFEICAO', '2026-12-05T18:00:00'),
    R('REFEICAO', '2026-12-06T06:45:00'),
    R('ATIVIDADE', '2026-12-06T06:50:00'),
  ];

  it('o sono da noite aparece nos dois dias', () => {
    expect(registrosDoDia(registros, '2026-12-06', agora)).toHaveLength(3);
    expect(registrosDoDia(registros, '2026-12-05', agora)).toHaveLength(3);
  });

  it('conta só a parte do sono que caiu no dia', () => {
    const hojeResumo = resumirDia(registros, '2026-12-06', agora);
    expect(hojeResumo.minutosSono).toBe(6 * 60 + 30);
    expect(hojeResumo.refeicoes).toBe(1);
    expect(hojeResumo.ultimaRefeicao).toBe('2026-12-06T06:45:00-03:00');
    expect(hojeResumo.atividades).toBe(1);
    expect(hojeResumo.acordouEm).toBe('2026-12-06T06:30:00-03:00');
    expect(hojeResumo.dormindoDesde).toBeNull();

    const ontem = resumirDia(registros, '2026-12-05', agora);
    expect(ontem.minutosSono).toBe(60 + 3 * 60);
    expect(ontem.sonos).toBe(2);
  });

  it('sono em andamento conta até agora e só hoje', () => {
    const dormindo = [R('SONO', '2026-12-06T05:30:00')];
    const r = resumirDia(dormindo, '2026-12-06', agora);
    expect(r.dormindoDesde).toBe('2026-12-06T05:30:00-03:00');
    expect(r.minutosSono).toBe(90);

    const daNoite = [R('SONO', '2026-12-05T22:00:00')];
    expect(registrosDoDia(daNoite, '2026-12-06', agora)).toHaveLength(1);
    expect(resumirDia(daNoite, '2026-12-06', agora).minutosSono).toBe(7 * 60);
    expect(resumirDia(daNoite, '2026-12-05', agora).minutosSono).toBe(0);
  });
});
