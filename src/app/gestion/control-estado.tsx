"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { cambiarEstado } from "@/app/actions/gestion";
import {
  estadoInicialGestion,
  TRANSICIONES_ESTADO,
  type EstadoTicket,
  type ResultadoGestion,
} from "@/lib/gestion";
import { ETIQUETAS_ESTADO } from "@/lib/tickets";
import styles from "./gestion.module.css";

type Props = {
  ticketId: string;
  folio: string;
  estado: EstadoTicket;
};

export function ControlEstado({ ticketId, folio, estado }: Props) {
  const router = useRouter();
  const transiciones = TRANSICIONES_ESTADO[estado];
  const [state, formAction, pending] = useActionState(
    async (anterior: ResultadoGestion, formData: FormData) => {
      const resultado = await cambiarEstado(anterior, formData);
      if (resultado.estatus === "ok" && resultado.ticketId === ticketId) {
        router.refresh();
      }
      return resultado;
    },
    estadoInicialGestion
  );

  if (transiciones.length === 0) {
    return <span className={styles.sinAccion}>Sin transiciones</span>;
  }

  return (
    <form action={formAction} className={styles.controlEstado}>
      <input type="hidden" name="ticketId" value={ticketId} />

      <label className={styles.oculto} htmlFor={`estado-${ticketId}`}>
        Nuevo estado para {folio}
      </label>
      <select
        id={`estado-${ticketId}`}
        name="estadoNuevo"
        defaultValue=""
        disabled={pending}
        required
      >
        <option value="">Avanzar a…</option>
        {transiciones.map((destino) => (
          <option key={destino} value={destino}>
            {ETIQUETAS_ESTADO[destino]}
          </option>
        ))}
      </select>

      <input
        type="text"
        name="comentario"
        placeholder="Comentario (opcional)"
        maxLength={1000}
        disabled={pending}
      />

      <button type="submit" className={styles.botonAccion} disabled={pending}>
        {pending ? "Guardando…" : "Aplicar"}
      </button>

      {state.estatus === "error" && state.ticketId === ticketId && (
        <p className={styles.error} role="alert">
          {state.mensaje}
        </p>
      )}
    </form>
  );
}
