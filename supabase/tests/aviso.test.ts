import { describe, expect, it } from 'vitest';
import { montarAviso } from '../functions/notificar/aviso';

describe('texto das notificações', () => {
  it('mensagem: texto, foto e foto com legenda', () => {
    expect(montarAviso('mensagens', { texto: 'Chego às 18h' }, 'Pai')).toEqual({
      titulo: '💬 Pai',
      corpo: 'Chego às 18h',
      url: '/chat',
    });
    expect(montarAviso('mensagens', { texto: null, foto: 'x/y.jpg' }, 'Mãe')?.corpo).toBe('📷 Foto');
    expect(montarAviso('mensagens', { texto: 'Olha', foto: 'x/y.jpg' }, 'Mãe')?.corpo).toBe('📷 Olha');
  });

  it('refeição no horário de Natal', () => {
    const a = montarAviso(
      'registros',
      { tipo: 'REFEICAO', descricao: 'Papinha', quantidade: 'REGULAR', inicio: '2026-12-06T15:30:00Z' },
      'Mãe',
    );
    expect(a).toEqual({ titulo: '🍽️ Refeição', corpo: 'Mãe: Papinha · comeu bem · às 12:30', url: '/rotina' });
  });

  it('sono dormindo e sono completo', () => {
    expect(
      montarAviso('registros', { tipo: 'SONO', descricao: 'Soneca', inicio: '2026-12-06T16:10:00Z', fim: null }, 'Pai')
        ?.corpo,
    ).toBe('Pai: Soneca · dormindo desde 13:10');
    expect(
      montarAviso(
        'registros',
        { tipo: 'SONO', descricao: 'Sono da noite', inicio: '2026-12-06T00:00:00Z', fim: '2026-12-06T09:30:00Z' },
        'Pai',
      )?.corpo,
    ).toBe('Pai: Sono da noite das 21:00 às 06:30 (9h 30min)');
  });

  it('atividade e agenda', () => {
    expect(
      montarAviso('registros', { tipo: 'ATIVIDADE', descricao: 'Banho', inicio: '2026-12-06T21:00:00Z' }, 'Mãe')?.corpo,
    ).toBe('Mãe: Banho · às 18:00');
    expect(
      montarAviso('eventos', { titulo: 'Pediatra', data: '2026-12-11', hora: '09:00:00' }, 'Mãe')?.corpo,
    ).toBe('Mãe marcou: Pediatra · sex. 11/12 às 09:00');
    expect(montarAviso('eventos', { titulo: 'Aniversário', data: '2026-12-20', hora: null }, 'Pai')?.corpo).toBe(
      'Pai marcou: Aniversário · dom. 20/12 o dia todo',
    );
  });
});
