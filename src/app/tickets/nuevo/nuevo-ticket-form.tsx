"use client";

import { useActionState } from "react";
import Link from "next/link";
import { crearTicket } from "@/app/actions/tickets";
import {
  estadoInicialCrearTicket,
  IMPACTOS,
  SERVICE_TYPES,
  URGENCIAS,
  type OpcionCatalogo,
} from "@/lib/tickets";
import styles from "../tickets.module.css";

type Props = {
  ubicaciones: OpcionCatalogo[];
  categorias: OpcionCatalogo[];
};

export function NuevoTicketForm({ ubicaciones, categorias }: Props) {
  const [state, formAction, pending] = useActionState(
    crearTicket,
    estadoInicialCrearTicket
  );

  return (
    <form action={formAction} className={styles.formulario} noValidate>
      <fieldset className={styles.seccion} disabled={pending}>
        <legend>Datos de la solicitud</legend>

        <div className={styles.campo}>
          <label htmlFor="serviceType">Tipo de servicio</label>
          <select
            id="serviceType"
            name="serviceType"
            defaultValue={state.valores.serviceType ?? "INCIDENTE"}
          >
            {SERVICE_TYPES.map((opcion) => (
              <option key={opcion.value} value={opcion.value}>
                {opcion.label}
              </option>
            ))}
          </select>
          {state.errores.serviceType && (
            <span className={styles.errorCampo}>{state.errores.serviceType}</span>
          )}
        </div>

        <div className={styles.renglon}>
          <div className={styles.campo}>
            <label htmlFor="locationId">Ubicación</label>
            <select
              id="locationId"
              name="locationId"
              defaultValue={state.valores.locationId ?? ""}
            >
              <option value="">Selecciona una ubicación</option>
              {ubicaciones.map((opcion) => (
                <option key={opcion.id} value={opcion.id}>
                  {opcion.etiqueta}
                </option>
              ))}
            </select>
            {state.errores.locationId && (
              <span className={styles.errorCampo}>
                {state.errores.locationId}
              </span>
            )}
          </div>

          <div className={styles.campo}>
            <label htmlFor="categoryId">Categoría</label>
            <select
              id="categoryId"
              name="categoryId"
              defaultValue={state.valores.categoryId ?? ""}
            >
              <option value="">Selecciona una categoría</option>
              {categorias.map((opcion) => (
                <option key={opcion.id} value={opcion.id}>
                  {opcion.etiqueta}
                </option>
              ))}
            </select>
            {state.errores.categoryId && (
              <span className={styles.errorCampo}>
                {state.errores.categoryId}
              </span>
            )}
          </div>
        </div>

        <div className={styles.renglon}>
          <div className={styles.campo}>
            <label htmlFor="urgencia">Urgencia</label>
            <select
              id="urgencia"
              name="urgencia"
              defaultValue={state.valores.urgencia ?? "MEDIA"}
            >
              {URGENCIAS.map((opcion) => (
                <option key={opcion.value} value={opcion.value}>
                  {opcion.label}
                </option>
              ))}
            </select>
            {state.errores.urgencia && (
              <span className={styles.errorCampo}>{state.errores.urgencia}</span>
            )}
          </div>

          <div className={styles.campo}>
            <label htmlFor="impacto">Impacto</label>
            <select
              id="impacto"
              name="impacto"
              defaultValue={state.valores.impacto ?? "MEDIO"}
            >
              {IMPACTOS.map((opcion) => (
                <option key={opcion.value} value={opcion.value}>
                  {opcion.label}
                </option>
              ))}
            </select>
            {state.errores.impacto && (
              <span className={styles.errorCampo}>{state.errores.impacto}</span>
            )}
          </div>
        </div>

        <div className={styles.campo}>
          <label htmlFor="titulo">Título</label>
          <input
            id="titulo"
            name="titulo"
            type="text"
            maxLength={200}
            placeholder="Ej. Impresora sin respuesta en el laboratorio 3"
            defaultValue={state.valores.titulo ?? ""}
          />
          {state.errores.titulo && (
            <span className={styles.errorCampo}>{state.errores.titulo}</span>
          )}
        </div>

        <div className={styles.campo}>
          <label htmlFor="descripcion">Descripción</label>
          <textarea
            id="descripcion"
            name="descripcion"
            rows={5}
            maxLength={2000}
            placeholder="Describe qué ocurre, desde cuándo y qué recursos están afectados."
            defaultValue={state.valores.descripcion ?? ""}
          />
          {state.errores.descripcion && (
            <span className={styles.errorCampo}>
              {state.errores.descripcion}
            </span>
          )}
        </div>
      </fieldset>

      {state.estatus === "error" && (
        <p className={styles.errorGeneral} role="alert">
          {state.mensaje}
        </p>
      )}

      <div className={styles.accionesFormulario}>
        <button type="submit" className={styles.botonPrimario} disabled={pending}>
          {pending ? "Registrando…" : "Registrar ticket"}
        </button>
        <Link href="/tickets" className={styles.volver}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
