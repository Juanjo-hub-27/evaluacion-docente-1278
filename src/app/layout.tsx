import type { Metadata } from "next";
import { AuthProvider } from "@/components/AuthProvider";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Evaluación Anual de Desempeño Docente — Decreto 1278 (Colombia)",
  description:
    "Aplicación web pública para gestionar la Evaluación Anual de Desempeño Docente del Decreto Ley 1278 de 2002 (Guía 31 del MEN): Anexos 1, 2 y 5.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <AuthProvider>
          <Navbar />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
          <footer className="no-print border-t border-slate-200 bg-white">
            <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
              <p>
                Basado en el <strong>Decreto Ley 1278 de 2002</strong>, la{" "}
                <strong>Guía Metodológica 31 (MEN)</strong> y la{" "}
                <strong>Directiva Ministerial 26 de 2010</strong> (calificación única anual).
              </p>
              <p>
                Fase 2 · Modo local en tu navegador o sincronización en la nube con Supabase.
              </p>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
