import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { OpcionCatalogo } from "@/lib/tickets";
import { NuevoTicketForm } from "./nuevo-ticket-form";
import styles from "../tickets.module.css";

export default function NuevoTicketPage() {
  return (
    <Suspense fallback={<main className={styles.main}>Cargando catálogos…</main>}>
      <Formulario />
    </Suspense>
  );
}

async function Formulario() {
  await connection();
  const profile = await requireProfile();

  const [ubicaciones, categorias] = await Promise.all([
    prisma.location.findMany({
      where: { activo: true },
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true, codigo: true },
    }),
    prisma.serviceCategory.findMany({
      where: { activo: true },
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true, parentId: true },
    }),
  ]);

  const nombresCategorias = new Map(
    categorias.map((categoria) => [categoria.id, categoria.nombre])
  );
  const opcionesUbicaciones: OpcionCatalogo[] = ubicaciones.map((ubicacion) => ({
    id: ubicacion.id,
    etiqueta: `${ubicacion.nombre} (${ubicacion.codigo})`,
  }));
  const opcionesCategorias: OpcionCatalogo[] = categorias
    .map((categoria) => ({
      id: categoria.id,
      etiqueta: categoria.parentId
        ? `${nombresCategorias.get(categoria.parentId) ?? "General"} · ${categoria.nombre}`
        : categoria.nombre,
    }))
    .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, "es"));

  return (
    <main className={styles.main}>
      <div className={styles.cabecera}>
        <Link href="/tickets" className={styles.volver}>
          ← Mis solicitudes
        </Link>
        <span className={styles.badge}>FASE 4 · Portal del solicitante</span>
        <h1>Levantar una solicitud</h1>
        <p>
          Captura la incidencia o petición de servicio. El folio y la prioridad
          SLA se generan automáticamente.
        </p>
        <p className={styles.usuario}>Solicitante: {profile.nombreCompleto}</p>
      </div>

      <NuevoTicketForm
        ubicaciones={opcionesUbicaciones}
        categorias={opcionesCategorias}
      />
    </main>
  );
}
