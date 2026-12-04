import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { requireGestor } from "@/lib/auth";
import { ESTADOS_TICKET } from "@/lib/gestion";
import { prisma } from "@/lib/prisma";
import { ETIQUETAS_ESTADO } from "@/lib/tickets";
import { ActualizarMetricas } from "./actualizar-metricas";
import styles from "./admin.module.css";

const formatearFecha = new Intl.DateTimeFormat("es-MX", {
  timeZone: "America/Monterrey",
  dateStyle: "medium",
  timeStyle: "short",
});

const formatearNumero = (valor: number, decimales = 1): string =>
  new Intl.NumberFormat("es-MX", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(valor);

const formatearPorcentaje = (valor: number | null): string =>
  valor === null ? "—" : `${formatearNumero(valor)}%`;

function estrellas(valor: number): string {
  const acotado = Math.min(5, Math.max(0, valor));
  return "★".repeat(acotado) + "☆".repeat(5 - acotado);
}

function cumplioSla(
  resueltoAt: Date | null,
  fechaLimite: Date | null
): boolean {
  return (
    resueltoAt !== null &&
    fechaLimite !== null &&
    resueltoAt.getTime() <= fechaLimite.getTime()
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={<main className={styles.main}>Cargando métricas…</main>}
    >
      <DashboardEjecutivo />
    </Suspense>
  );
}

async function DashboardEjecutivo() {
  await connection();
  const profile = await requireGestor();

  const tickets = await prisma.ticket.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      folio: true,
      titulo: true,
      status: true,
      createdAt: true,
      resueltoAt: true,
      fechaLimite: true,
      slaPriority: {
        select: { id: true, nombre: true, color: true },
      },
      satisfactionSurvey: {
        select: { calificacion: true, comentario: true, createdAt: true },
      },
    },
  });

  const total = tickets.length;
  const abiertos = tickets.filter(
    (ticket) => ticket.status !== "RESUELTO" && ticket.status !== "CERRADO"
  ).length;
  const resueltos = tickets.filter((ticket) => ticket.resueltoAt !== null);
  const conSla = resueltos.filter((ticket) => ticket.fechaLimite !== null);
  const dentroSla = resueltos.filter((ticket) =>
    cumplioSla(ticket.resueltoAt, ticket.fechaLimite)
  );
  const cumplimiento =
    conSla.length > 0 ? (dentroSla.length / conSla.length) * 100 : null;

  const horasResolucion = resueltos
    .map((ticket) =>
      ticket.resueltoAt
        ? (ticket.resueltoAt.getTime() - ticket.createdAt.getTime()) / 3_600_000
        : null
    )
    .filter((horas): horas is number => horas !== null);
  const mttr =
    horasResolucion.length > 0
      ? horasResolucion.reduce((suma, horas) => suma + horas, 0) /
        horasResolucion.length
      : null;

  const encuestas = tickets.flatMap((ticket) =>
    ticket.satisfactionSurvey ? [ticket.satisfactionSurvey] : []
  );
  const csat =
    encuestas.length > 0
      ? encuestas.reduce((suma, encuesta) => suma + encuesta.calificacion, 0) /
        encuestas.length
      : null;

  const porEstado = ESTADOS_TICKET.map((estado) => ({
    estado,
    total: tickets.filter((ticket) => ticket.status === estado).length,
  }));

  const prioridades = new Map<
    string,
    { nombre: string; color: string | null; total: number; conSla: number; dentro: number }
  >();
  for (const ticket of tickets) {
    if (!ticket.slaPriority) continue;
    const actual = prioridades.get(ticket.slaPriority.id) ?? {
      nombre: ticket.slaPriority.nombre,
      color: ticket.slaPriority.color,
      total: 0,
      conSla: 0,
      dentro: 0,
    };
    actual.total += 1;
    if (ticket.resueltoAt && ticket.fechaLimite) {
      actual.conSla += 1;
      if (cumplioSla(ticket.resueltoAt, ticket.fechaLimite)) actual.dentro += 1;
    }
    prioridades.set(ticket.slaPriority.id, actual);
  }
  const prioridadesOrdenadas = [...prioridades.values()].sort((a, b) =>
    a.nombre.localeCompare(b.nombre, "es")
  );

  const ultimasEncuestas = tickets
    .flatMap((ticket) =>
      ticket.satisfactionSurvey
        ? [
            {
              ...ticket.satisfactionSurvey,
              folio: ticket.folio,
              titulo: ticket.titulo,
            },
          ]
        : []
    )
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 6);

  return (
    <main className={styles.main}>
      <header className={styles.cabecera}>
        <div>
          <span className={styles.badge}>FASE 6 · Dashboard ejecutivo</span>
          <h1>Indicadores de servicio</h1>
          <p>
            {profile.nombreCompleto} · {profile.roleNombre} · KPIs calculados
            sobre todos los tickets del sistema.
          </p>
        </div>
        <div className={styles.enlaces}>
          <Link href="/gestion" className={styles.enlace}>
            Consola SPOC
          </Link>
          <Link href="/dashboard" className={styles.enlace}>
            ← Volver al panel
          </Link>
        </div>
      </header>

      <ActualizarMetricas />

      <section className={styles.kpis} aria-label="Indicadores principales">
        <article className={styles.kpi}>
          <span className={styles.kpiEtiqueta}>Cumplimiento de SLA</span>
          <strong className={styles.kpiValor}>
            {formatearPorcentaje(cumplimiento)}
          </strong>
          <p>
            {conSla.length === 0
              ? "Sin tickets resueltos con fecha límite."
              : `${dentroSla.length} de ${conSla.length} resueltos dentro del SLA.`}
          </p>
          <div className={styles.barra} aria-hidden="true">
            <span
              style={{
                width: `${Math.min(100, Math.max(0, cumplimiento ?? 0))}%`,
              }}
            />
          </div>
        </article>

        <article className={styles.kpi}>
          <span className={styles.kpiEtiqueta}>MTTR</span>
          <strong className={styles.kpiValor}>
            {mttr === null ? "—" : `${formatearNumero(mttr)} h`}
          </strong>
          <p>
            {resueltos.length === 0
              ? "Sin tickets resueltos."
              : `Tiempo medio de resolución sobre ${resueltos.length} tickets.`}
          </p>
        </article>

        <article className={styles.kpi}>
          <span className={styles.kpiEtiqueta}>CSAT promedio</span>
          <strong className={styles.kpiValor}>
            {csat === null ? "—" : `${formatearNumero(csat, 2)} / 5`}
          </strong>
          <p>
            {encuestas.length === 0
              ? "Aún no hay encuestas registradas."
              : `${encuestas.length} ${
                  encuestas.length === 1 ? "encuesta" : "encuestas"
                } registradas.`}
          </p>
          {csat !== null && (
            <span className={styles.estrellasKpi} aria-hidden="true">
              {estrellas(Math.round(csat))}
            </span>
          )}
        </article>

        <article className={styles.kpi}>
          <span className={styles.kpiEtiqueta}>Tickets abiertos</span>
          <strong className={styles.kpiValor}>{abiertos}</strong>
          <p>{total} tickets en total.</p>
        </article>
      </section>

      <section className={styles.grid}>
        <div className={styles.card}>
          <h2>Tickets por estado</h2>
          <ul className={styles.distribucion}>
            {porEstado.map(({ estado, total: cantidad }) => (
              <li key={estado}>
                <span>{ETIQUETAS_ESTADO[estado] ?? estado}</span>
                <strong>{cantidad}</strong>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.card}>
          <h2>Cumplimiento por prioridad SLA</h2>
          {prioridadesOrdenadas.length === 0 ? (
            <p className={styles.vacio}>Sin tickets con prioridad calculada.</p>
          ) : (
            <table className={styles.tabla}>
              <thead>
                <tr>
                  <th>Prioridad</th>
                  <th>Total</th>
                  <th>Con SLA</th>
                  <th>Cumplimiento</th>
                </tr>
              </thead>
              <tbody>
                {prioridadesOrdenadas.map((prioridad) => {
                  const porcentaje =
                    prioridad.conSla > 0
                      ? (prioridad.dentro / prioridad.conSla) * 100
                      : null;
                  return (
                    <tr key={prioridad.nombre}>
                      <td>
                        <span
                          className={styles.puntoColor}
                          style={{
                            backgroundColor: prioridad.color ?? "#94a3b8",
                          }}
                        />
                        {prioridad.nombre}
                      </td>
                      <td>{prioridad.total}</td>
                      <td>{prioridad.conSla}</td>
                      <td>{formatearPorcentaje(porcentaje)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className={styles.card}>
        <h2>Últimas evaluaciones CSAT</h2>
        {ultimasEncuestas.length === 0 ? (
          <p className={styles.vacio}>
            Aún no hay evaluaciones. Califica un ticket resuelto desde Mis
            solicitudes.
          </p>
        ) : (
          <ul className={styles.encuestas}>
            {ultimasEncuestas.map((encuesta) => (
              <li key={`${encuesta.folio}-${encuesta.createdAt.toISOString()}`}>
                <div className={styles.encuestaCabecera}>
                  <div>
                    <span className={styles.folio}>{encuesta.folio}</span>
                    <strong>{encuesta.titulo}</strong>
                  </div>
                  <span className={styles.estrellasKpi} aria-hidden="true">
                    {estrellas(encuesta.calificacion)}
                  </span>
                </div>
                {encuesta.comentario && (
                  <p className={styles.comentario}>“{encuesta.comentario}”</p>
                )}
                <small>{formatearFecha.format(encuesta.createdAt)}</small>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
