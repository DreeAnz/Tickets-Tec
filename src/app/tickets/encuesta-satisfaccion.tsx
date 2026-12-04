"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { crearEncuesta } from "@/app/actions/csat";
import {
  CALIFICACIONES_CSAT,
  COMENTARIO_MAX,
  estadoInicialEncuesta,
  type EncuestaState,
} from "@/lib/csat";
import styles from "./tickets.module.css";

type Props = {
  ticketId: string;
  folio: string;
};

export function EncuestaSatisfaccion({ ticketId, folio }: Props) {
  const router = useRouter();
  const [calificacion, setCalificacion] = useState(0);
  const [state, formAction, pending] = useActionState(
    async (anterior: EncuestaState, formData: FormData) => {
      const resultado = await crearEncuesta(anterior, formData);
      if (resultado.estatus === "ok" && resultado.ticketId === ticketId) {
        router.refresh();
      }
      return resultado;
    },
    estadoInicialEncuesta
  );

  return (
    <form action={formAction} className={styles.encuesta}>
      <input type="hidden" name="ticketId" value={ticketId} />

      <h3>Evalúa la atención recibida</h3>
      <p className={styles.encuestaAyuda}>
        Ticket {folio} · tu opinión nos ayuda a mejorar el servicio.
      </p>

      <fieldset className={styles.encuestaEstrellas} disabled={pending}>
        <legend>Calificación</legend>
        <div className={styles.estrellas}>
          {CALIFICACIONES_CSAT.map((valor) => (
            <label
              key={valor}
              className={`${styles.estrella} ${
                calificacion >= valor ? styles.estrellaActiva : ""
              }`}
            >
              <input
                type="radio"
                name="calificacion"
                value={valor}
                checked={calificacion === valor}
                onChange={() => setCalificacion(valor)}
                className={styles.oculto}
                required
              />
              <span aria-hidden="true">★</span>
              <span className={styles.oculto}>
                {valor} de 5 estrellas
              </span>
            </label>
          ))}
        </div>
        <span className={styles.encuestaAyuda}>
          {calificacion > 0
            ? `${calificacion} de 5 estrellas`
            : "Selecciona de 1 a 5 estrellas"}
        </span>
      </fieldset>

      <div className={styles.campo}>
        <label htmlFor={`comentario-${ticketId}`}>
          Comentario (opcional)
        </label>
        <textarea
          id={`comentario-${ticketId}`}
          name="comentario"
          rows={3}
          maxLength={COMENTARIO_MAX}
          placeholder="¿Qué funcionó bien? ¿Qué podemos mejorar?"
          disabled={pending}
        />
      </div>

      {state.estatus === "error" && state.ticketId === ticketId && (
        <p className={styles.errorGeneral} role="alert">
          {state.mensaje}
        </p>
      )}
      {state.estatus === "ok" && state.ticketId === ticketId && (
        <p className={styles.encuestaExito} role="status">
          {state.mensaje}
        </p>
      )}

      <div className={styles.encuestaAcciones}>
        <button
          type="submit"
          className={styles.botonPrimario}
          disabled={pending || calificacion === 0}
        >
          {pending ? "Enviando…" : "Enviar evaluación"}
        </button>
        <span className={styles.encuestaAyuda}>
          Solo puedes evaluar una vez.
        </span>
      </div>
    </form>
  );
}
