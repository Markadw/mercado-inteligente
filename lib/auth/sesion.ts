import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export type UsuarioVerificado = { id: string; email: string | null };

/**
 * Identidad verificada en el servidor. getClaims() valida la firma del JWT
 * (o consulta Auth si el proyecto usa claves simétricas); getSession() no se
 * usa para autorizar porque solo lee la cookie sin verificarla.
 */
export async function obtenerUsuario() {
  // Supabase usa el reloj al inicializar y validar la sesión.
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (error || typeof sub !== "string" || sub.length === 0) {
    return { supabase, usuario: null };
  }
  const email = typeof data?.claims?.email === "string" ? data.claims.email : null;
  return { supabase, usuario: { id: sub, email } satisfies UsuarioVerificado };
}

/** Para páginas protegidas: sin sesión válida redirige a /login. */
export async function requerirUsuario() {
  const resultado = await obtenerUsuario();
  if (!resultado.usuario) redirect("/login");
  return { supabase: resultado.supabase, usuario: resultado.usuario };
}
