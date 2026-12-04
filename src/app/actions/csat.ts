"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import {
  CALIFICACIONES_CSAT,
  COMENTARIO_MAX,
  type CalificacionCsat,
  type EncuestaState,
} from "@/lib/csat";
import { UUID_REGEX } from "@/lib/gestion";
import { prisma } from "@/lib/prisma";

function texto(formData: FormData, campo: string): string {
  const dato = formData.get(campo);
  return typeof dato === "string" ? dato.trim() : "";
}

export async function crearEncuesta(
  _estadoAnterior: EncuestaState,
  formData: FormData
): Promise<EncuestaState> {
  const profile = await requireProfile();
  const ticketId = texto(formData, "ticketId");
  const calificacionTexto = texto(formData, "calificacion");
  const comentario = texto(formData, "comentario");

  if (!UUID_REGEX.test(ticketId)) {
    return { estatus: "error", mensaje: "El ticket seleccionado no es válido." };
  }

  const calificacion = Number(calificacionTexto);
  if (!CALIFICACIONES_CSAT.includes(calificacion as CalificacionCsat)) {
    return {
      estatus: "error",
      mensaje: "Selecciona una calificación entre 1 y 5 estrellas.",
      ticketId,
    };
  }
  if (comentario.length > COMENTARIO_MAX) {
    return {
      estatus: "error",
      mensaje: `El comentario no puede superar ${COMENTARIO_MAX} caracteres.`,
      ticketId,
    };
  }

  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: {
      id: true,
      folio: true,
      status: true,
      solicitanteId: true,
      satisfactionSurvey: { select: { id: true } },
    },
  });

  if (!ticket) {
    return {
      estatus: "error",
      mensaje: "No se encontró el ticket solicitado.",
      ticketId,
    };
  }
  if (ticket.solicitanteId !== profile.userId) {
    return {
      estatus: "error",
      mensaje: "Solo puedes evaluar los tickets que tú registraste.",
      ticketId,
    };
  }
  if (ticket.status !== "RESUELTO" && ticket.status !== "CERRADO") {
    return {
      estatus: "error",
      mensaje: "Solo puedes evaluar tickets resueltos o cerrados.",
      ticketId,
    };
  }
  if (ticket.satisfactionSurvey) {
    return {
      estatus: "error",
      mensaje: "Este ticket ya fue evaluado.",
      ticketId,
    };
  }

  try {
    await prisma.satisfactionSurvey.create({
      data: {
        ticketId,
        evaluadorId: profile.userId,
        calificacion,
        comentario: comentario || null,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        estatus: "error",
        mensaje: "Este ticket ya fue evaluado.",
        ticketId,
      };
    }
    return {
      estatus: "error",
      mensaje: "No se pudo registrar tu evaluación. Intenta nuevamente.",
      ticketId,
    };
  }

  revalidatePath("/tickets");
  revalidatePath("/admin");

  return {
    estatus: "ok",
    mensaje: `Gracias por evaluar ${ticket.folio}.`,
    ticketId,
  };
}
