import './index.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { Toaster } from 'sonner';
import { ProvedorAutenticacao } from '@/auth/Autenticacao';
import { ExigeLogin } from '@/auth/ExigeLogin';
import { Layout } from '@/layout/Layout';
import { iniciarAtualizacao } from '@/lib/atualizacao';
import { supabaseConfigurado } from '@/lib/supabase';
import { PaginaAgenda } from '@/paginas/agenda/Agenda';
import { PaginaChat } from '@/paginas/chat/Chat';
import { PaginaLogin } from '@/paginas/Login';
import { PaginaRotina } from '@/paginas/rotina/Rotina';

iniciarAtualizacao();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true },
  },
});

const router = createBrowserRouter([
  { path: '/login', element: <PaginaLogin /> },
  {
    element: (
      <ExigeLogin>
        <Layout />
      </ExigeLogin>
    ),
    children: [
      { index: true, element: <Navigate to="/rotina" replace /> },
      { path: 'rotina', element: <PaginaRotina /> },
      { path: 'agenda', element: <PaginaAgenda /> },
      { path: 'chat', element: <PaginaChat /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);

function ConfiguracaoPendente() {
  return (
    <main className="mx-auto max-w-lg p-8">
      <h1 className="text-xl font-bold">Falta configurar o Supabase</h1>
      <p className="mt-3 text-tinta-suave">
        Copie <code>web/.env.example</code> para <code>web/.env.local</code>, preencha a chave e reinicie o
        servidor.
      </p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {supabaseConfigurado ? (
      <QueryClientProvider client={queryClient}>
        <ProvedorAutenticacao>
          <RouterProvider router={router} />
        </ProvedorAutenticacao>
        <Toaster
          position="top-center"
          theme="system"
          richColors
          offset={{ top: 'calc(env(safe-area-inset-top) + 12px)' }}
          mobileOffset={{ top: 'calc(env(safe-area-inset-top) + 8px)' }}
          toastOptions={{ className: 'rounded-2xl!' }}
        />
      </QueryClientProvider>
    ) : (
      <ConfiguracaoPendente />
    )}
  </StrictMode>,
);
