import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  ETIQUETAS_ESTADO,
  ETIQUETAS_IMPACTO,
  ETIQUETAS_SERVICIO,
  ETIQUETAS_URGENCIA,
} from "@/lib/tickets";
import { ActualizarSolicitudes } from "./actualizar-solicitudes";
import { EncuestaSatisfaccion } from "./encuesta-satisfaccion";
import styles from "./tickets.module.css";

type Busqueda = { [key: string]: string | string[] | undefined };
type Props = { searchParams: Promise<Busqueda> };

const formatearFecha = new Intl.DateTimeFormat("es-MX", {
  timeZone: "America/Monterrey",
  dateStyle: "medium",
  timeStyle: "short",
});

function estrellas(valor: number): string {
  const acotado = Math.min(5, Math.max(0, valor));
  return "★".repeat(acotado) + "☆".repeat(5 - acotado);
}

const CLASES_ESTADO: Record<string, string> = {
  REGISTRADO: styles.estadoRegistrado,
  TRABAJO_EN_CURSO: styles.estadoCurso,
  SUSPENDIDO: styles.estadoSuspendido,
  RESUELTO: styles.estadoResuelto,
  CERRADO: styles.estadoCerrado,
};

export default function TicketsPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={<main className={styles.main}>Cargando solicitudes…</main>}
    >
      <MisSolicitudes searchParams={searchParams} />
    </Suspense>
  );
}

async function MisSolicitudes({ searchParams }: Props) {
  await connection();
  const [profile, params] = await Promise.all([requireProfile(), searchParams]);

  const tickets = await prisma.ticket.findMany({
    where: { solicitanteId: profile.userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      folio: true,
      titulo: true,
      descripcion: true,
      serviceType: true,
      status: true,
      urgencia: true,
      impacto: true,
      createdAt: true,
      fechaLimite: true,
      location: { select: { nombre: true } },
      category: { select: { nombre: true } },
      slaPriority: { select: { nombre: true, color: true } },
      satisfactionSurvey: {
        select: { calificacion: true, comentario: true, createdAt: true },
      },
    },
  });

  const folioCreado = Array.isArray(params.creado)
    ? params.creado[0]
    : params.creado;
  const ticketCreado = tickets.find((ticket) => ticket.folio === folioCreado);

  return (
    <main className={styles.main}>
      <header className={styles.cabecera}>
        <span className={styles.badge}>FASE 6 · Portal del solicitante</span>
        <h1>Mis solicitudes</h1>
        <p>
          Seguimiento de tus incidencias y peticiones de servicio. Cuando un
          ticket sea resuelto podrás calificar la atención recibida.
        </p>
        <div className={styles.accionesCabecera}>
          <Link href="/tickets/nuevo" className={styles.botonPrimario}>
            + Levantar ticket
          </Link>
          <Link href="/dashboard" className={styles.volver}>
            ← Volver al panel
          </Link>
        </div>
      </header>

      {ticketCreado && (
        <div className={styles.exito} role="status">
          Ticket registrado correctamente: <strong>{ticketCreado.folio}</strong>
        </div>
      )}

      <ActualizarSolicitudes />

      {tickets.length === 0 ? (
        <div className={styles.vacio}>
          <h2>Aún no tienes solicitudes</h2>
          <p>
            Cuando levantes tu primer ticket podrás consultar aquí su folio,
            estado y fecha límite de atención.
          </p>
          <Link href="/tickets/nuevo" className={styles.botonPrimario}>
            Levantar mi primer ticket
          </Link>
        </div>
      ) : (
        <section className={styles.lista} aria-label="Listado de solicitudes">
          {tickets.map((ticket) => (
            <article className={styles.tarjeta} key={ticket.id}>
              <header className={styles.tarjetaCabecera}>
                <div>
                  <span className={styles.folio}>{ticket.folio}</span>
                  <h2>{ticket.titulo}</h2>
                </div>
                <span
                  className={`${styles.estado} ${CLASES_ESTADO[ticket.status] ?? ""}`}
                >
                  {ETIQUETAS_ESTADO[ticket.status] ?? ticket.status}
                </span>
              </header>

              <p className={styles.descripcion}>{ticket.descripcion}</p>

              <dl className={styles.detalles}>
                <div>
                  <dt>Tipo</dt>
                  <dd>
                    {ETIQUETAS_SERVICIO[ticket.serviceType] ??
                      ticket.serviceType}
                  </dd>
                </div>
                <div>
                  <dt>Ubicación</dt>
                  <dd>{ticket.location.nombre}</dd>
                </div>
                <div>
                  <dt>Categoría</dt>
                  <dd>{ticket.category.nombre}</dd>
                </div>
                <div>
                  <dt>Urgencia</dt>
                  <dd>
                    {ETIQUETAS_URGENCIA[ticket.urgencia] ?? ticket.urgencia}
                  </dd>
                </div>
                <div>
                  <dt>Impacto</dt>
                  <dd>{ETIQUETAS_IMPACTO[ticket.impacto] ?? ticket.impacto}</dd>
                </div>
                <div>
                  <dt>Prioridad SLA</dt>
                  <dd>
                    <span
                      className={styles.puntoColor}
                      style={{
                        backgroundColor: ticket.slaPriority?.color ?? "#94a3b8",
                      }}
                    />
                    {ticket.slaPriority?.nombre ?? "Por asignar"}
                  </dd>
                </div>
                <div>
                  <dt>Fecha límite</dt>
                  <dd>
                    {ticket.fechaLimite
                      ? formatearFecha.format(ticket.fechaLimite)
                      : "Por calcular"}
                  </dd>
                </div>
                <div>
                  <dt>Registrado</dt>
                  <dd>{formatearFecha.format(ticket.createdAt)}</dd>
                </div>
              </dl>

              {ticket.satisfactionSurvey ? (
                <div className={styles.encuestaResumen}>
                  <h3>Tu evaluación CSAT</h3>
                  <p
                    className={styles.estrellasValor}
                    aria-label={`${ticket.satisfactionSurvey.calificacion} de 5 estrellas`}
                  >
                    {estrellas(ticket.satisfactionSurvey.calificacion)}
                  </p>
                  {ticket.satisfactionSurvey.comentario && (
                    <p className={styles.comentarioTexto}>
                      “{ticket.satisfactionSurvey.comentario}”
                    </p>
                  )}
                  <small>
                    Registrada el{" "}
                    {formatearFecha.format(ticket.satisfactionSurvey.createdAt)}
                  </small>
                </div>
              ) : (ticket.status === "RESUELTO" ||
                  ticket.status === "CERRADO") ? (
                <EncuestaSatisfaccion ticketId={ticket.id} folio={ticket.folio} />
              ) : null}
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
