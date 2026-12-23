"use client";

import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { useAuth } from "@/components/AuthProvider";
import { cargarEstadoLocal } from "@/lib/storage";
import type { EstadoEvaluacionLocal } from "@/lib/types";

/**
 * Identificador del ámbito local actual:
 * - undefined: la sesión todavía se está resolviendo.
 * - null: sin sesión (borrador anónimo).
 * - userId: espacio propio de ese usuario.
 */
export function useAmbitoLocal(): string | null | undefined {
  const { supabaseConfigured, user, loading } = useAuth();
  if (!supabaseConfigured) return null;
  if (loading) return undefined;
  return user?.id ?? null;
}

/**
 * Carga el estado local del ámbito actual y lo vuelve a cargar cada vez que
 * cambia el usuario (inicio de sesión, cierre de sesión o cambio de cuenta),
 * de modo que el estado en memoria nunca conserve el expediente de otro usuario.
 *
 * ambitoCargado es el ámbito al que pertenece el estado en memoria. El guardado
 * automático solo debe escribir cuando ambitoCargado === ambito.
 */
export function useCargarEstadoPorAmbito(
  setEstado: Dispatch<SetStateAction<EstadoEvaluacionLocal>>,
  setCargado: Dispatch<SetStateAction<boolean>>,
  alCambiarAmbito?: () => void
): {
  ambito: string | null | undefined;
  ambitoCargado: string | null | undefined;
} {
  const ambito = useAmbitoLocal();
  const [ambitoCargado, setAmbitoCargado] = useState<string | null | undefined>(
    undefined
  );
  const previoRef = useRef<string | null | undefined>(undefined);
  const callbackRef = useRef(alCambiarAmbito);
  callbackRef.current = alCambiarAmbito;

  useEffect(() => {
    if (ambito === undefined) return;
    const cambio = previoRef.current !== undefined && previoRef.current !== ambito;
    if (cambio) {
      setCargado(false);
      callbackRef.current?.();
    }
    setEstado(cargarEstadoLocal());
    previoRef.current = ambito;
    setAmbitoCargado(ambito);
    setCargado(true);
  }, [ambito, setEstado, setCargado]);

  return { ambito, ambitoCargado };
}
