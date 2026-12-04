"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import styles from "./tickets.module.css";

export function ActualizarSolicitudes() {
  const router = useRouter();
  const [pendiente, startTransition] = useTransition();

  useEffect(() => {
    const temporizador = setInterval(() => {
      startTransition(() => router.refresh());
    }, 30000);
    return () => clearInterval(temporizador);
  }, [router]);

  return (
    <div className={styles.actualizar}>
      <button
        type="button"
        onClick={() => startTransition(() => router.refresh())}
        disabled={pendiente}
      >
        {pendiente ? "Actualizando…" : "Actualizar ahora"}
      </button>
      <span>Actualización automática cada 30 s</span>
    </div>
  );
}
