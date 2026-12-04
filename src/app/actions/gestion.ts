"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireGestor, requireStaff } from "@/lib/auth";
import {
  ESTADOS_TICKET,
  TRANSICIONES_ESTADO,
  UUID_REGEX,
  type EstadoTicket,
  type ResultadoGestion,
} from "@/lib/gestion";
import { ETIQUETAS_ESTADO } from "@/lib/tickets";
import { prisma } from "@/lib/prisma";

function texto(formData: FormData, campo: string): string {
  const dato = formData.get(campo);
  return typeof dato === "string" ? dato.trim() : "";
}

function esEstado(dato: string): dato is EstadoTicket {
  return (ESTADOS_TICKET as readonly string[]).includes(dato);
}

export async function asignarTecnico(
  _estadoAnterior: ResultadoGestion,
  formData: FormData
): Promise<ResultadoGestion> {
  await requireGestor();
  const ticketId = texto(formData, "ticketId");
  const tecnicoId = texto(formData, "tecnicoId");

  if (!UUID_REGEX.test(ticketId)) {
    return { estatus: "error", mensaje: "El ticket seleccionado no es válido." };
  }
  if (tecnicoId && !UUID_REGEX.test(tecnicoId)) {
    return {
      estatus: "error",
      mensaje: "El técnico seleccionado no es válido.",
      ticketId,
    };
  }

  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: { id: true, folio: true, status: true },
  });

  if (!ticket) {
    return {
      estatus: "error",
      mensaje: "No se encontró el ticket solicitado.",
      ticketId,
    };
  }
  if (ticket.status === "CERRADO") {
    return {
      estatus: "error",
      mensaje: "No se puede modificar la asignación de un ticket cerrado.",
      ticketId,
    };
  }

  let nombreTecnico: string | null = null;
  if (tecnicoId) {
    const tecnico = await prisma.user.findFirst({
      where: { id: tecnicoId, activo: true, role: { nombre: "Técnico" } },
      select: { nombreCompleto: true },
    });
    if (!tecnico) {
      return {
        estatus: "error",
        mensaje: "El técnico seleccionado no existe o no está activo.",
        ticketId,
      };
    }
    nombreTecnico = tecnico.nombreCompleto;
  }

  try {
    await prisma.ticket.update({
      where: { id: ticketId },
      data: { tecnicoId: tecnicoId || null },
    });
  } catch {
    return {
      estatus: "error",
      mensaje: "No se pudo guardar la asignación. Intenta nuevamente.",
      ticketId,
    };
  }

  revalidatePath("/gestion");
  revalidatePath("/tickets");

  return {
    estatus: "ok",
    mensaje: nombreTecnico
      ? `${ticket.folio} asignado a ${nombreTecnico}.`
      : `${ticket.folio} quedó sin asignar.`,
    ticketId,
  };
}

type ResultadoTransicion =
  | { error: string }
  | { folio: string; anterior: EstadoTicket; nuevo: EstadoTicket };

export async function cambiarEstado(
  _estadoAnterior: ResultadoGestion,
  formData: FormData
): Promise<ResultadoGestion> {
  const usuario = await requireStaff();
  const ticketId = texto(formData, "ticketId");
  const estadoTexto = texto(formData, "estadoNuevo");
  const comentario = texto(formData, "comentario").slice(0, 1000);

  if (!UUID_REGEX.test(ticketId)) {
    return { estatus: "error", mensaje: "El ticket seleccionado no es válido." };
  }
  if (!esEstado(estadoTexto)) {
    return {
      estatus: "error",
      mensaje: "El estado solicitado no es válido.",
      ticketId,
    };
  }

  let resultado: ResultadoTransicion;
  try {
    resultado = await prisma.$transaction(
      async (tx): Promise<ResultadoTransicion> => {
        const ticket = await tx.ticket.findUnique({
          where: { id: ticketId },
          select: { id: true, folio: true, status: true },
        });

        if (!ticket) return { error: "No se encontró el ticket solicitado." };

        const anterior = ticket.status as EstadoTicket;
        if (!TRANSICIONES_ESTADO[anterior].includes(estadoTexto)) {
          return {
            error: `Transición no permitida: ${ETIQUETAS_ESTADO[anterior]} → ${ETIQUETAS_ESTADO[estadoTexto]}.`,
          };
        }

        const datos: Prisma.TicketUncheckedUpdateInput = { status: estadoTexto };
        if (estadoTexto === "RESUELTO") datos.resueltoAt = new Date();
        if (estadoTexto === "CERRADO") datos.cerradoAt = new Date();

        await tx.ticket.update({ where: { id: ticketId }, data: datos });
        await tx.statusHistory.create({
          data: {
            ticketId,
            estadoAnterior: anterior,
            estadoNuevo: estadoTexto,
            comentario: comentario || null,
            cambiadoPor: usuario.userId,
          },
        });

        return { folio: ticket.folio, anterior, nuevo: estadoTexto };
      }
    );
  } catch {
    return {
      estatus: "error",
      mensaje: "No se pudo registrar el cambio de estado. Intenta nuevamente.",
      ticketId,
    };
  }

  if ("error" in resultado) {
    return { estatus: "error", mensaje: resultado.error, ticketId };
  }

  revalidatePath("/gestion");
  revalidatePath("/tickets");

  return {
    estatus: "ok",
    mensaje: `${resultado.folio}: ${ETIQUETAS_ESTADO[resultado.anterior]} → ${ETIQUETAS_ESTADO[resultado.nuevo]}.`,
    ticketId,
  };
}
