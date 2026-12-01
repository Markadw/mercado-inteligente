"use server";

import { redirect } from "next/navigation";
import { esAdministrador } from "@/lib/admin/datos";
import { createClient } from "@/lib/supabase/server";

export type EstadoLogin = { error: string | null; email: string };

function mensajeDeError(codigo: string | undefined, estado: number | undefined) {
  if (codigo === "invalid_credentials") return "Correo o contraseña incorrectos.";
  if (codigo === "email_not_confirmed") return "Tu correo aún no está confirmado.";
  if (codigo === "user_banned") return "Esta cuenta está bloqueada.";
  if (codigo === "over_request_rate_limit" || estado === 429) {
    return "Demasiados intentos. Espera unos minutos y vuelve a intentarlo.";
  }
  return "No pudimos iniciar sesión. Inténtalo de nuevo.";
}

export async function iniciarSesion(
  _previo: EstadoLogin,
  formData: FormData,
): Promise<EstadoLogin> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Escribe tu correo y tu contraseña.", email };
  }

  const supabase = await createClient();
  let error: { code?: string; status?: number } | null = null;
  try {
    ({ error } = await supabase.auth.signInWithPassword({ email, password }));
  } catch {
    return { error: "No pudimos conectar con el servicio. Revisa tu conexión.", email };
  }

  if (error) return { error: mensajeDeError(error.code, error.status), email };

  // La sesión queda en cookies (lib/supabase/server.ts); proxy.ts la renueva.
  redirect(await esAdministrador(supabase) ? "/admin" : "/panel");
}
