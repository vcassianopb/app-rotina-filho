import { useEffect, useSyncExternalStore } from 'react';
import { supabase } from './supabase';

/**
 * Notificações deste celular (Web Push).
 * No iPhone só funcionam no app adicionado à Tela de Início (iOS 16.4+).
 */
export type EstadoNotificacoes =
  | 'carregando'
  | 'sem-suporte'
  | 'instalar' // iPhone pelo Safari: precisa abrir pelo ícone da tela inicial
  | 'bloqueado' // a pessoa negou; só nos Ajustes do celular
  | 'desligado'
  | 'ligado';

const CHAVE_PUBLICA = import.meta.env.VITE_VAPID_PUBLICA as string | undefined;

export const ehIPhone = /iPhone|iPad|iPod/.test(navigator.userAgent);
const instalado =
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

// ── Estado compartilhado (menu da conta e aviso na Rotina) ─────────────────

let estado: EstadoNotificacoes = 'carregando';
/** Detalhe técnico de por que está indisponível (aparece no menu da conta). */
export let motivoNotificacoes = '';
const ouvintes = new Set<() => void>();
function definir(novo: EstadoNotificacoes, motivo = '') {
  estado = novo;
  motivoNotificacoes = motivo;
  ouvintes.forEach((f) => f());
}

/** Espera o service worker ficar pronto (até 10 s; no 1º acesso ele ainda está instalando). */
async function registroDoServiceWorker(): Promise<ServiceWorkerRegistration | undefined> {
  if (!('serviceWorker' in navigator)) return undefined;
  const existente = await navigator.serviceWorker.getRegistration();
  if (existente?.active) return existente;
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<undefined>((ok) => setTimeout(() => ok(undefined), 10_000)),
  ]);
}

function nomeDoAparelho(): string {
  if (ehIPhone) return 'iPhone';
  if (/Android/.test(navigator.userAgent)) return 'Android';
  return 'Navegador';
}

async function salvarAssinatura(assinatura: PushSubscription) {
  const j = assinatura.toJSON();
  const { error } = await supabase.rpc('registrar_aparelho', {
    p_endpoint: j.endpoint!,
    p_p256dh: j.keys!.p256dh,
    p_auth: j.keys!.auth,
    p_aparelho: nomeDoAparelho(),
  });
  if (error) throw error;
}

let conferido = false;

/** Descobre o estado atual; se já estiver ligado, confirma a assinatura no banco. */
async function conferir() {
  if (ehIPhone && !instalado) return definir('instalar');
  if (!CHAVE_PUBLICA) return definir('sem-suporte', 'chave de notificações ausente');
  if (!('PushManager' in window) || !('Notification' in window)) return definir('sem-suporte', 'sem PushManager/Notification');
  if (Notification.permission === 'denied') return definir('bloqueado');

  const registro = await registroDoServiceWorker();
  if (!registro) return definir('sem-suporte', 'o app ainda não terminou de instalar; feche e abra de novo'); // ou modo de desenvolvimento
  const assinatura = await registro.pushManager.getSubscription();
  if (assinatura && Notification.permission === 'granted') {
    definir('ligado');
    // O endereço pode mudar com o tempo; mantém o banco em dia (1x por abertura).
    if (!conferido) {
      conferido = true;
      salvarAssinatura(assinatura).catch(() => (conferido = false));
    }
  } else {
    definir('desligado');
  }
}

function chaveEmBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const bruto = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(bruto.length));
  for (let i = 0; i < bruto.length; i++) bytes[i] = bruto.charCodeAt(i);
  return bytes;
}

/** Pede permissão e liga as notificações neste celular. Chamar a partir de um toque. */
export async function ativarNotificacoes(): Promise<EstadoNotificacoes> {
  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') {
    definir(permissao === 'denied' ? 'bloqueado' : 'desligado');
    return estado;
  }
  const registro = await navigator.serviceWorker.ready;
  const assinatura =
    (await registro.pushManager.getSubscription()) ??
    (await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveEmBytes(CHAVE_PUBLICA!) }));
  await salvarAssinatura(assinatura);
  conferido = true;
  definir('ligado');
  return estado;
}

/** Para de receber neste celular (também usado ao sair da conta). */
export async function desativarNotificacoes() {
  const registro = await registroDoServiceWorker();
  const assinatura = await registro?.pushManager.getSubscription();
  if (assinatura) {
    await supabase.rpc('remover_aparelho', { p_endpoint: assinatura.endpoint });
    await assinatura.unsubscribe();
  }
  if (estado === 'ligado') definir('desligado');
}

export function useNotificacoes(): EstadoNotificacoes {
  const atual = useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => estado,
  );
  useEffect(() => {
    void conferir().catch((e) => definir('sem-suporte', String((e as Error)?.message ?? e)));
    // Volta dos Ajustes do celular com a permissão mudada
    const aoVoltar = () => document.visibilityState === 'visible' && void conferir().catch(() => {});
    document.addEventListener('visibilitychange', aoVoltar);
    return () => document.removeEventListener('visibilitychange', aoVoltar);
  }, []);
  return atual;
}
