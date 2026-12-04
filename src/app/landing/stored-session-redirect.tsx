"use client";

import { useEffect } from "react";

import { hasStoredSupabaseSession } from "@/lib/supabase/stored-session";

/**
 * Si el navegador ya tiene una sesión guardada, el sitio público lleva directo a la app (/login),
 * que restaura la sesión y la pantalla en que quedó el usuario. Así, al volver desde otra app
 * (Safari recarga la pestaña o el ícono de inicio abre en "/"), no hay que volver a entrar.
 * No renderiza nada.
 */
export function StoredSessionRedirect() {
  useEffect(() => {
    let storage: Storage | null = null;
    try {
      storage = window.localStorage;
    } catch {
      return;
    }
    if (hasStoredSupabaseSession(process.env.NEXT_PUBLIC_SUPABASE_URL, storage)) {
      window.location.replace("/login");
    }
  }, []);

  return null;
}
