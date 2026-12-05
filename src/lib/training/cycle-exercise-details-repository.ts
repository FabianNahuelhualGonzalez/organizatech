import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  parseCycleExerciseDetails,
  type CycleExerciseDetails,
} from "@/lib/training/cycle-exercise-details";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class CycleExerciseDetailsUnavailableError extends Error {
  constructor() {
    super("Detalle de ejercicios no disponible");
    this.name = "CycleExerciseDetailsUnavailableError";
  }
}

/**
 * Lee el detalle por ejercicio de un ciclo propio. Falla cerrado si la sesión no pertenece al
 * usuario esperado antes o después de la lectura (logout o cambio de cuenta en vuelo).
 */
export async function getOwnCycleExerciseDetails(
  userId: string,
  cycleId: string,
): Promise<CycleExerciseDetails> {
  const client = getSupabaseBrowserClient();
  if (!client || !UUID.test(userId) || !UUID.test(cycleId)) throw new CycleExerciseDetailsUnavailableError();

  async function verify() {
    const session = await client!.auth.getSession();
    if (session.error || session.data.session?.user.id !== userId) {
      throw new CycleExerciseDetailsUnavailableError();
    }
  }

  await verify();
  const result = await client.rpc("get_own_training_cycle_exercise_details", { p_cycle_id: cycleId });
  if (result.error) throw new CycleExerciseDetailsUnavailableError();
  await verify();
  return parseCycleExerciseDetails(result.data, cycleId);
}
