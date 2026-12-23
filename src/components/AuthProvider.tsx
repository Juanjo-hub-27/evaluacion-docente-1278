"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Session, SupabaseClient, User } from "@supabase/supabase-js";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  definirAmbitoLocal,
  limpiarDatosLocalesAlCerrarSesion,
} from "@/lib/storage";

interface AuthContextValue {
  supabase: SupabaseClient | null;
  supabaseConfigured: boolean;
  session: Session | null;
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  supabase: null,
  supabaseConfigured: false,
  session: null,
  user: null,
  loading: false,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabaseConfigured = isSupabaseConfigured();
  const supabase = useMemo(() => getSupabaseClient(), []);

  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(supabaseConfigured);
  /** Último usuario autenticado conocido (para limpiar su copia local al salir). */
  const ultimoUsuarioRef = useRef<string | null>(null);

  useEffect(() => {
    if (!supabase) {
      definirAmbitoLocal(null);
      setLoading(false);
      return;
    }

    let activo = true;

    const aplicarSesion = (nextSession: Session | null, evento?: string) => {
      const nextId = nextSession?.user?.id ?? null;
      const anterior = ultimoUsuarioRef.current;
      const cerroSesion =
        !nextId && (evento === "SIGNED_OUT" || anterior !== null);
      if (cerroSesion) {
        // Cierre de sesión explícito o expiración: borrar la copia local del
        // usuario que salió y cualquier residuo heredado.
        limpiarDatosLocalesAlCerrarSesion(anterior);
      } else {
        definirAmbitoLocal(nextId);
      }
      if (nextId) ultimoUsuarioRef.current = nextId;
      else if (cerroSesion) ultimoUsuarioRef.current = null;
    };

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!activo) return;
        const s = data.session ?? null;
        aplicarSesion(s, s ? "INITIAL_SESSION" : undefined);
        setSession(s);
        setLoading(false);
      })
      .catch(() => {
        if (!activo) return;
        definirAmbitoLocal(null);
        setSession(null);
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!activo) return;
      aplicarSesion(nextSession ?? null, event);
      setSession(nextSession ?? null);
      setLoading(false);
    });

    return () => {
      activo = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    const saliente = ultimoUsuarioRef.current ?? session?.user?.id ?? null;
    let errorRemoto: unknown = null;
    try {
      const { error } = await supabase.auth.signOut();
      errorRemoto = error;
    } catch (err) {
      errorRemoto = err;
    } finally {
      // Aunque falle la revocación remota, la copia local se borra por privacidad.
      limpiarDatosLocalesAlCerrarSesion(saliente);
      ultimoUsuarioRef.current = null;
      setSession(null);
    }
    if (errorRemoto) throw errorRemoto;
  }, [supabase, session]);

  const value = useMemo<AuthContextValue>(
    () => ({
      supabase,
      supabaseConfigured,
      session,
      user: session?.user ?? null,
      loading,
      signOut,
    }),
    [supabase, supabaseConfigured, session, loading, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
