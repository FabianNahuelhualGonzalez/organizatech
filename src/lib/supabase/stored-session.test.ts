import assert from "node:assert/strict";
import test from "node:test";

import { readStoredSupabaseAuthIdentity } from "./client";
import { getSupabaseAuthStorageKey, hasStoredSupabaseSession } from "./stored-session";

const supabaseUrl = "https://abcdefghijklmnop.supabase.co";
const userId = "0b8f4c1e-2d3a-4b5c-8d6e-7f8091a2b3c4";

function storageWith(entries: Record<string, string>): Pick<Storage, "getItem"> {
  return { getItem: (key) => entries[key] ?? null };
}

test("usa la misma clave de storage que Supabase Auth", () => {
  const key = getSupabaseAuthStorageKey(supabaseUrl);
  assert.equal(key, "sb-abcdefghijklmnop-auth-token");
  const storage = storageWith({
    [key!]: JSON.stringify({ refresh_token: "refresh-token-1", user: { id: userId } }),
  });
  assert.equal(hasStoredSupabaseSession(supabaseUrl, storage), true);
  assert.deepEqual(readStoredSupabaseAuthIdentity(supabaseUrl, storage), {
    userId,
    refreshToken: "refresh-token-1",
  });
});

test("no detecta sesión sin storage, sin URL o con datos incompletos", () => {
  const key = getSupabaseAuthStorageKey(supabaseUrl)!;
  assert.equal(hasStoredSupabaseSession(supabaseUrl, null), false);
  assert.equal(hasStoredSupabaseSession(undefined, storageWith({})), false);
  assert.equal(hasStoredSupabaseSession(supabaseUrl, storageWith({})), false);
  assert.equal(hasStoredSupabaseSession(supabaseUrl, storageWith({ [key]: "no-json" })), false);
  assert.equal(
    hasStoredSupabaseSession(supabaseUrl, storageWith({ [key]: JSON.stringify({ user: { id: userId } }) })),
    false,
  );
  assert.equal(
    hasStoredSupabaseSession(supabaseUrl, storageWith({ [key]: JSON.stringify({ refresh_token: "x" }) })),
    false,
  );
});

test("una storage que lanza error no rompe el sitio", () => {
  const throwing: Pick<Storage, "getItem"> = {
    getItem() {
      throw new Error("blocked");
    },
  };
  assert.equal(hasStoredSupabaseSession(supabaseUrl, throwing), false);
});
