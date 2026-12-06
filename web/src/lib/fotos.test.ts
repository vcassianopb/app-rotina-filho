import { describe, expect, it } from 'vitest';
import { medidaReduzida, resumoMensagem } from './fotos';

describe('medidaReduzida', () => {
  it('reduz o lado maior para 1600 mantendo a proporção', () => {
    expect(medidaReduzida(4032, 3024)).toEqual({ largura: 1600, altura: 1200 });
    expect(medidaReduzida(3024, 4032)).toEqual({ largura: 1200, altura: 1600 });
  });
  it('não aumenta foto pequena', () => {
    expect(medidaReduzida(800, 600)).toEqual({ largura: 800, altura: 600 });
  });
});

describe('resumoMensagem', () => {
  it('foto sem texto, foto com legenda e só texto', () => {
    expect(resumoMensagem({ texto: null, foto: 'a/b.jpg' })).toBe('📷 Foto');
    expect(resumoMensagem({ texto: 'Olha ele', foto: 'a/b.jpg' })).toBe('📷 Olha ele');
    expect(resumoMensagem({ texto: 'Oi', foto: null })).toBe('Oi');
  });
});
