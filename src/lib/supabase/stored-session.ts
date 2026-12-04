/**
 * Lectura liviana (sin cargar supabase-js) de si el navegador tiene una sesión de Supabase guardada.
 *
 * Sólo revisa que exista la entrada de storage con usuario y refresh token; no valida ni renueva
 * nada. La validación real la hace la app en /login al restaurar la sesión.
 */
const MAX_STORED_SUPABASE_SESSION_LENGTH = 128 * 1024;

export function getSupabaseAuthStorageKey(supabaseUrl: string | undefined): string | null {
  if (!supabaseUrl) return null;
  try {
    const projectNamespace = new URL(supabaseUrl.trim()).hostname.split(".")[0]?.toLowerCase() ?? "";
    if (!/^[a-z0-9-]{1,63}$/.test(projectNamespace)) return null;
    return `sb-${projectNamespace}-auth-token`;
  } catch {
    return null;
  }
}

export function hasStoredSupabaseSession(
  supabaseUrl: string | undefined,
  storage: Pick<Storage, "getItem"> | null,
): boolean {
  if (!storage) return false;
  const storageKey = getSupabaseAuthStorageKey(supabaseUrl);
  if (!storageKey) return false;
  try {
    const serialized = storage.getItem(storageKey);
    if (!serialized || serialized.length > MAX_STORED_SUPABASE_SESSION_LENGTH) return false;
    const value: unknown = JSON.parse(serialized);
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const record = value as Record<string, unknown>;
    const user = record.user;
    if (!user || typeof user !== "object" || Array.isArray(user)) return false;
    const userId = (user as Record<string, unknown>).id;
    return typeof record.refresh_token === "string"
      && record.refresh_token.length > 0
      && typeof userId === "string"
      && userId.length > 0;
  } catch {
    return false;
  }
}
