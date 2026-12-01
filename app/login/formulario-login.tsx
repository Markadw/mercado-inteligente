"use client";

import { useActionState, useId, useState } from "react";
import { iniciarSesion, type EstadoLogin } from "./acciones";

const inicial: EstadoLogin = { error: null, email: "" };

const campo =
  "block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-600/15";

export function FormularioLogin() {
  const [estado, accion, enviando] = useActionState(iniciarSesion, inicial);
  const [visible, setVisible] = useState(false);
  const ids = { email: useId(), password: useId(), error: useId() };

  return (
    <form action={accion} className="flex flex-col gap-4" noValidate>
      {estado.error && (
        <p
          id={ids.error}
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {estado.error}
        </p>
      )}

      <div>
        <label htmlFor={ids.email} className="mb-1.5 block text-sm font-medium text-slate-800">
          Correo
        </label>
        <input
          id={ids.email}
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={estado.email}
          key={estado.email}
          aria-describedby={estado.error ? ids.error : undefined}
          className={campo}
        />
      </div>

      <div>
        <label htmlFor={ids.password} className="mb-1.5 block text-sm font-medium text-slate-800">
          Contraseña
        </label>
        <div className="relative">
          <input
            id={ids.password}
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
            aria-describedby={estado.error ? ids.error : undefined}
            className={`${campo} pr-24`}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-pressed={visible}
            aria-controls={ids.password}
            className="absolute inset-y-1 right-1 rounded-md px-3 text-sm font-medium text-emerald-800 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-700"
          >
            {visible ? "Ocultar" : "Mostrar"}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={enviando}
        className="mt-2 inline-flex h-11 items-center justify-center rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-wait disabled:opacity-70"
      >
        {enviando ? "Entrando…" : "Iniciar sesión"}
      </button>
    </form>
  );
}
