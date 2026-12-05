import assert from "node:assert/strict";
import test from "node:test";

import { translatePersistenceError } from "@/lib/supabase/auth-errors";

test("el duplicado por día de ciclo muestra el mismo aviso que el duplicado por rutina", () => {
  const expected = "Ya existe un entrenamiento registrado para esta rutina y fecha.";
  assert.equal(
    translatePersistenceError({ message: "Ya existe un entrenamiento registrado para este dia y fecha" }),
    expected,
  );
  assert.equal(
    translatePersistenceError({ message: "Ya existe un entrenamiento registrado para esta rutina y fecha" }),
    expected,
  );
});
