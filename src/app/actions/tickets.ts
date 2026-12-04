"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  IMPACTOS,
  SERVICE_TYPES,
  URGENCIAS,
  type CrearTicketState,
} from "@/lib/tickets";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TITULO_MIN = 5;
const TITULO_MAX = 200;
const DESCRIPCION_MIN = 10;
const DESCRIPCION_MAX = 2000;

function valor(formData: FormData, campo: string): string {
  const dato = formData.get(campo);
  return typeof dato === "string" ? dato.trim() : "";
}

function opcionValida<T extends string>(
  dato: string,
  opciones: readonly { readonly value: T }[]
): T | null {
  return opciones.find((opcion) => opcion.value === dato)?.value ?? null;
}

export async function crearTicket(
  _estadoAnterior: CrearTicketState,
  formData: FormData
): Promise<CrearTicketState> {
  const profile = await requireProfile();

  const servicio = valor(formData, "serviceType");
  const ubicacion = valor(formData, "locationId");
  const categoria = valor(formData, "categoryId");
  const urgenciaTexto = valor(formData, "urgencia");
  const impactoTexto = valor(formData, "impacto");
  const titulo = valor(formData, "titulo");
  const descripcion = valor(formData, "descripcion");

  const valores: CrearTicketState["valores"] = {
    serviceType: servicio,
    locationId: ubicacion,
    categoryId: categoria,
    urgencia: urgenciaTexto,
    impacto: impactoTexto,
    titulo,
    descripcion,
  };
  const errores: CrearTicketState["errores"] = {};

  const serviceType = opcionValida(servicio, SERVICE_TYPES);
  const urgencia = opcionValida(urgenciaTexto, URGENCIAS);
  const impacto = opcionValida(impactoTexto, IMPACTOS);

  if (!serviceType) {
    errores.serviceType = "Selecciona un tipo de servicio válido.";
  }
  if (!ubicacion) {
    errores.locationId = "Selecciona la ubicación donde ocurre la incidencia.";
  } else if (!UUID_REGEX.test(ubicacion)) {
    errores.locationId = "La ubicación seleccionada no es válida.";
  }
  if (!categoria) {
    errores.categoryId = "Selecciona una categoría de servicio.";
  } else if (!UUID_REGEX.test(categoria)) {
    errores.categoryId = "La categoría seleccionada no es válida.";
  }
  if (!urgencia) {
    errores.urgencia = "Selecciona una urgencia válida.";
  }
  if (!impacto) {
    errores.impacto = "Selecciona un impacto válido.";
  }
  if (titulo.length < TITULO_MIN || titulo.length > TITULO_MAX) {
    errores.titulo = `El título debe tener entre ${TITULO_MIN} y ${TITULO_MAX} caracteres.`;
  }
  if (
    descripcion.length < DESCRIPCION_MIN ||
    descripcion.length > DESCRIPCION_MAX
  ) {
    errores.descripcion = `La descripción debe tener entre ${DESCRIPCION_MIN} y ${DESCRIPCION_MAX} caracteres.`;
  }

  const [ubicacionExiste, categoriaExiste] = await Promise.all([
    !errores.locationId
      ? prisma.location.findFirst({
          where: { id: ubicacion, activo: true },
          select: { id: true },
        })
      : Promise.resolve(null),
    !errores.categoryId
      ? prisma.serviceCategory.findFirst({
          where: { id: categoria, activo: true },
          select: { id: true },
        })
      : Promise.resolve(null),
  ]);

  if (!ubicacionExiste) {
    errores.locationId = "La ubicación ya no está disponible.";
  }
  if (!categoriaExiste) {
    errores.categoryId = "La categoría ya no está disponible.";
  }

  if (
    !serviceType ||
    !urgencia ||
    !impacto ||
    !ubicacionExiste ||
    !categoriaExiste ||
    Object.keys(errores).length > 0
  ) {
    return {
      estatus: "error",
      mensaje: "Corrige los campos marcados antes de continuar.",
      errores,
      valores,
    };
  }

  let folio: string;
  try {
    const ticket = await prisma.ticket.create({
      data: {
        solicitanteId: profile.userId,
        locationId: ubicacionExiste.id,
        categoryId: categoriaExiste.id,
        serviceType,
        urgencia,
        impacto,
        titulo,
        descripcion,
      },
      select: { folio: true },
    });
    folio = ticket.folio;
  } catch {
    return {
      estatus: "error",
      mensaje:
        "No se pudo registrar el ticket. Intenta nuevamente o contacta al gestor de tickets.",
      errores,
      valores,
    };
  }

  revalidatePath("/tickets");
  redirect(`/tickets?creado=${encodeURIComponent(folio)}`);
}
