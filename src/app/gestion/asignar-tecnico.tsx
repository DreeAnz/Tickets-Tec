"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { asignarTecnico } from "@/app/actions/gestion";
import {
  estadoInicialGestion,
  type ResultadoGestion,
  type TecnicoOpcion,
} from "@/lib/gestion";
import styles from "./gestion.module.css";

type Props = {
  ticketId: string;
  folio: string;
  tecnicoId: string | null;
  tecnicos: TecnicoOpcion[];
};

export function AsignarTecnico({ ticketId, folio, tecnicoId, tecnicos }: Props) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (anterior: ResultadoGestion, formData: FormData) => {
      const resultado = await asignarTecnico(anterior, formData);
      if (resultado.estatus === "ok" && resultado.ticketId === ticketId) {
        setAbierto(false);
        router.refresh();
      }
      return resultado;
    },
    estadoInicialGestion
  );

  return (
    <>
      <button
        type="button"
        className={styles.botonAccion}
        onClick={() => setAbierto(true)}
      >
        {tecnicoId ? "Cambiar" : "Asignar"}
      </button>

      {abierto && (
        <div
          className={styles.modalFondo}
          onMouseDown={(evento) => {
            if (evento.target === evento.currentTarget && !pending) {
              setAbierto(false);
            }
          }}
        >
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`asignar-${ticketId}`}
          >
            <h2 id={`asignar-${ticketId}`}>Asignar técnico</h2>
            <p className={styles.modalFolio}>{folio}</p>

            <form action={formAction}>
              <input type="hidden" name="ticketId" value={ticketId} />

              <label htmlFor={`tecnico-${ticketId}`}>Técnico disponible</label>
              <select
                id={`tecnico-${ticketId}`}
                name="tecnicoId"
                defaultValue={tecnicoId ?? ""}
                disabled={pending}
              >
                <option value="">Sin asignar</option>
                {tecnicos.map((tecnico) => (
                  <option key={tecnico.id} value={tecnico.id}>
                    {tecnico.nombre} — {tecnico.email}
                  </option>
                ))}
              </select>

              {state.estatus === "error" && state.ticketId === ticketId && (
                <p className={styles.error} role="alert">
                  {state.mensaje}
                </p>
              )}

              <div className={styles.modalAcciones}>
                <button
                  type="submit"
                  className={styles.botonPrimario}
                  disabled={pending}
                >
                  {pending ? "Guardando…" : "Guardar asignación"}
                </button>
                <button
                  type="button"
                  className={styles.botonSecundario}
                  onClick={() => setAbierto(false)}
                  disabled={pending}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
