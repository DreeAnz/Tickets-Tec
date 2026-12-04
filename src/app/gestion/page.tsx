import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { esGestor, requireStaff } from "@/lib/auth";
import {
  ESTADOS_TICKET,
  UUID_REGEX,
  type EstadoTicket,
  type FiltrosGestion,
  type TecnicoOpcion,
} from "@/lib/gestion";
import {
  ETIQUETAS_ESTADO,
  ETIQUETAS_SERVICIO,
  type OpcionCatalogo,
} from "@/lib/tickets";
import { prisma } from "@/lib/prisma";
import { AsignarTecnico } from "./asignar-tecnico";
import { ControlEstado } from "./control-estado";
import styles from "./gestion.module.css";

type Busqueda = { [key: string]: string | string[] | undefined };
type Props = { searchParams: Promise<Busqueda> };

const formatearFecha = new Intl.DateTimeFormat("es-MX", {
  timeZone: "America/Monterrey",
  dateStyle: "medium",
  timeStyle: "short",
});

const CLASES_ESTADO: Record<string, string> = {
  REGISTRADO: styles.estadoRegistrado,
  TRABAJO_EN_CURSO: styles.estadoCurso,
  SUSPENDIDO: styles.estadoSuspendido,
  RESUELTO: styles.estadoResuelto,
  CERRADO: styles.estadoCerrado,
};

function valorUnico(dato: string | string[] | undefined): string {
  return Array.isArray(dato) ? (dato[0] ?? "") : (dato ?? "");
}

export default function GestionPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={<main className={styles.main}>Cargando bandeja…</main>}
    >
      <Bandeja searchParams={searchParams} />
    </Suspense>
  );
}

async function Bandeja({ searchParams }: Props) {
  await connection();
  const [profile, params] = await Promise.all([requireStaff(), searchParams]);

  const estado = valorUnico(params.estado);
  const categoria = valorUnico(params.categoria);
  const prioridad = valorUnico(params.prioridad);
  const ubicacion = valorUnico(params.ubicacion);

  const filtros: FiltrosGestion = {
    estado: (ESTADOS_TICKET as readonly string[]).includes(estado) ? estado : "",
    categoria: UUID_REGEX.test(categoria) ? categoria : "",
    prioridad: UUID_REGEX.test(prioridad) ? prioridad : "",
    ubicacion: UUID_REGEX.test(ubicacion) ? ubicacion : "",
  };

  const where: Prisma.TicketWhereInput = {};
  if (!esGestor(profile)) where.tecnicoId = profile.userId;
  if (filtros.estado) where.status = filtros.estado as EstadoTicket;
  if (filtros.categoria) where.categoryId = filtros.categoria;
  if (filtros.prioridad) where.slaPriorityId = filtros.prioridad;
  if (filtros.ubicacion) where.locationId = filtros.ubicacion;

  const [tickets, ubicaciones, categorias, prioridades, tecnicos] =
    await Promise.all([
      prisma.ticket.findMany({
        where,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          folio: true,
          titulo: true,
          serviceType: true,
          status: true,
          createdAt: true,
          fechaLimite: true,
          solicitante: { select: { nombreCompleto: true, email: true } },
          tecnico: { select: { id: true, nombreCompleto: true } },
          location: { select: { nombre: true } },
          category: { select: { nombre: true } },
          slaPriority: { select: { nombre: true, color: true } },
          _count: { select: { statusHistory: true } },
        },
      }),
      prisma.location.findMany({
        where: { activo: true },
        orderBy: { nombre: "asc" },
        select: { id: true, nombre: true, codigo: true },
      }),
      prisma.serviceCategory.findMany({
        where: { activo: true },
        orderBy: { nombre: "asc" },
        select: { id: true, nombre: true },
      }),
      prisma.slaPriority.findMany({
        where: { activo: true },
        orderBy: { orden: "asc" },
        select: { id: true, nombre: true },
      }),
      prisma.user.findMany({
        where: { activo: true, role: { nombre: "Técnico" } },
        orderBy: { nombreCompleto: "asc" },
        select: { id: true, nombreCompleto: true, email: true },
      }),
    ]);

  const opcionesUbicaciones: OpcionCatalogo[] = ubicaciones.map((u) => ({
    id: u.id,
    etiqueta: `${u.nombre} (${u.codigo})`,
  }));
  const opcionesCategorias: OpcionCatalogo[] = categorias.map((c) => ({
    id: c.id,
    etiqueta: c.nombre,
  }));
  const opcionesPrioridades: OpcionCatalogo[] = prioridades.map((p) => ({
    id: p.id,
    etiqueta: p.nombre,
  }));
  const opcionesTecnicos: TecnicoOpcion[] = tecnicos.map((t) => ({
    id: t.id,
    nombre: t.nombreCompleto,
    email: t.email,
  }));
  const puedeAsignar = esGestor(profile);

  return (
    <main className={styles.main}>
      <header className={styles.cabecera}>
        <div>
          <span className={styles.badge}>FASE 5 · Consola SPOC</span>
          <h1>Bandeja de gestión</h1>
          <p>
            {profile.roleNombre} ·{" "}
            {puedeAsignar
              ? "visibilidad de todos los tickets"
              : "visibilidad de tus tickets asignados"}
          </p>
        </div>
        <div className={styles.enlacesCabecera}>
          {puedeAsignar && (
            <Link href="/admin" className={styles.volver}>
              Métricas ejecutivas →
            </Link>
          )}
          <Link href="/dashboard" className={styles.volver}>
            ← Volver al panel
          </Link>
        </div>
      </header>

      <form method="get" className={styles.filtros}>
        <div className={styles.campoFiltro}>
          <label htmlFor="estado">Estado</label>
          <select id="estado" name="estado" defaultValue={filtros.estado}>
            <option value="">Todos</option>
            {ESTADOS_TICKET.map((estadoTicket) => (
              <option key={estadoTicket} value={estadoTicket}>
                {ETIQUETAS_ESTADO[estadoTicket]}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.campoFiltro}>
          <label htmlFor="categoria">Categoría</label>
          <select id="categoria" name="categoria" defaultValue={filtros.categoria}>
            <option value="">Todas</option>
            {opcionesCategorias.map((opcion) => (
              <option key={opcion.id} value={opcion.id}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.campoFiltro}>
          <label htmlFor="prioridad">Prioridad SLA</label>
          <select id="prioridad" name="prioridad" defaultValue={filtros.prioridad}>
            <option value="">Todas</option>
            {opcionesPrioridades.map((opcion) => (
              <option key={opcion.id} value={opcion.id}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.campoFiltro}>
          <label htmlFor="ubicacion">Ubicación</label>
          <select id="ubicacion" name="ubicacion" defaultValue={filtros.ubicacion}>
            <option value="">Todas</option>
            {opcionesUbicaciones.map((opcion) => (
              <option key={opcion.id} value={opcion.id}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className={styles.botonPrimario}>
          Aplicar filtros
        </button>
        <Link href="/gestion" className={styles.limpiar}>
          Limpiar
        </Link>
      </form>

      <p className={styles.resumen}>
        {tickets.length} {tickets.length === 1 ? "resultado" : "resultados"}
      </p>

      <div className={styles.tablaContenedor}>
        <table className={styles.tabla}>
          <thead>
            <tr>
              <th>Folio / ticket</th>
              <th>Solicitante</th>
              <th>Ubicación / categoría</th>
              <th>Prioridad SLA</th>
              <th>Técnico</th>
              <th>Estado</th>
              <th>Fecha límite</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((ticket) => (
              <tr key={ticket.id}>
                <td>
                  <span className={styles.folio}>{ticket.folio}</span>
                  <strong className={styles.titulo}>{ticket.titulo}</strong>
                  <small className={styles.tipo}>
                    {ETIQUETAS_SERVICIO[ticket.serviceType] ??
                      ticket.serviceType}
                  </small>
                </td>
                <td>
                  <span>{ticket.solicitante.nombreCompleto}</span>
                  <small>{ticket.solicitante.email}</small>
                </td>
                <td>
                  <span>{ticket.location.nombre}</span>
                  <small>{ticket.category.nombre}</small>
                </td>
                <td>
                  <span
                    className={styles.puntoColor}
                    style={{
                      backgroundColor: ticket.slaPriority?.color ?? "#94a3b8",
                    }}
                  />
                  {ticket.slaPriority?.nombre ?? "Por asignar"}
                </td>
                <td>{ticket.tecnico?.nombreCompleto ?? "Sin asignar"}</td>
                <td>
                  <span
                    className={`${styles.estado} ${CLASES_ESTADO[ticket.status] ?? ""}`}
                  >
                    {ETIQUETAS_ESTADO[ticket.status] ?? ticket.status}
                  </span>
                  <small>{ticket._count.statusHistory} cambios</small>
                </td>
                <td>{formatearFecha.format(ticket.fechaLimite ?? ticket.createdAt)}</td>
                <td>
                  <div className={styles.accionesFila}>
                    {puedeAsignar && (
                      <AsignarTecnico
                        ticketId={ticket.id}
                        folio={ticket.folio}
                        tecnicoId={ticket.tecnico?.id ?? null}
                        tecnicos={opcionesTecnicos}
                      />
                    )}
                    <ControlEstado
                      ticketId={ticket.id}
                      folio={ticket.folio}
                      estado={ticket.status as EstadoTicket}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {tickets.length === 0 && (
        <div className={styles.vacio}>
          No hay tickets que coincidan con los filtros seleccionados.
        </div>
      )}
    </main>
  );
}
