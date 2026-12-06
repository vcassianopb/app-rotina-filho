import { useQuery } from '@tanstack/react-query';
import { supabase } from './supabase';

const BUCKET = 'fotos';
/** Lado maior da foto enviada. Na tela do celular não dá para ver diferença. */
const LADO_MAXIMO = 1600;
const QUALIDADE = 0.82;

/** Medidas para caber em LADO_MAXIMO mantendo a proporção (nunca aumenta). */
export function medidaReduzida(largura: number, altura: number, maximo = LADO_MAXIMO) {
  const escala = Math.min(1, maximo / Math.max(largura, altura));
  return { largura: Math.round(largura * escala), altura: Math.round(altura * escala) };
}

export type FotoPronta = { blob: Blob; largura: number; altura: number };

/**
 * Reduz a foto no próprio celular antes de enviar (de ~3 MB para ~300 KB).
 * O navegador já gira a foto conforme a orientação da câmera ao desenhar.
 */
export async function reduzirFoto(arquivo: File): Promise<FotoPronta> {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      throw new Error('Não deu para abrir essa foto. Tente outra ou tire um print dela.');
    }
    const { largura, altura } = medidaReduzida(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = largura;
    canvas.height = altura;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff'; // PNG transparente não fica preto no JPEG
    ctx.fillRect(0, 0, largura, altura);
    ctx.drawImage(img, 0, 0, largura, altura);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', QUALIDADE));
    if (!blob) throw new Error('Não deu para preparar a foto.');
    return { blob, largura, altura };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Envia para a pasta de quem manda e devolve o caminho no Storage. */
export async function enviarFoto(foto: FotoPronta, meuId: string): Promise<string> {
  const caminho = `${meuId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(caminho, foto.blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (error) throw error;
  return caminho;
}

/** Endereço temporário (1h) para mostrar uma foto do bucket privado. */
export function useUrlFoto(caminho: string) {
  return useQuery({
    queryKey: ['foto', caminho],
    staleTime: 50 * 60_000,
    gcTime: 60 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(caminho, 60 * 60);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

/** Texto curto de uma mensagem para avisos ("📷 Foto" quando só tem foto). */
export function resumoMensagem(m: { texto: string | null; foto: string | null }): string {
  const texto = m.texto?.trim() ?? '';
  if (!m.foto) return texto;
  return texto ? `📷 ${texto}` : '📷 Foto';
}
