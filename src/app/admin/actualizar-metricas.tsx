"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import styles from "./admin.module.css";

export function ActualizarMetricas() {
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
      <span>KPIs recalculados en cada actualización · automático cada 30 s</span>
    </div>
  );
}
