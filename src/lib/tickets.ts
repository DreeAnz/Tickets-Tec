export const SERVICE_TYPES = [
  { value: "INCIDENTE", label: "Incidencia" },
  { value: "PETICION_SERVICIO", label: "Petición de servicio" },
] as const;

export const URGENCIAS = [
  { value: "BAJA", label: "Baja" },
  { value: "MEDIA", label: "Media" },
  { value: "ALTA", label: "Alta" },
] as const;

export const IMPACTOS = [
  { value: "BAJO", label: "Bajo" },
  { value: "MEDIO", label: "Medio" },
  { value: "ALTO", label: "Alto" },
] as const;

export type CampoTicket =
  | "serviceType"
  | "locationId"
  | "categoryId"
  | "urgencia"
  | "impacto"
  | "titulo"
  | "descripcion";

export type CrearTicketState = {
  estatus: "inicial" | "error";
  mensaje: string;
  errores: Partial<Record<CampoTicket, string>>;
  valores: Partial<Record<CampoTicket, string>>;
};

export const estadoInicialCrearTicket: CrearTicketState = {
  estatus: "inicial",
  mensaje: "",
  errores: {},
  valores: {},
};

export const ETIQUETAS_ESTADO: Record<string, string> = {
  REGISTRADO: "Registrado",
  TRABAJO_EN_CURSO: "Trabajo en curso",
  SUSPENDIDO: "Suspendido",
  RESUELTO: "Resuelto",
  CERRADO: "Cerrado",
};

export const ETIQUETAS_SERVICIO: Record<string, string> = {
  INCIDENTE: "Incidencia",
  PETICION_SERVICIO: "Petición de servicio",
};

export const ETIQUETAS_URGENCIA: Record<string, string> = {
  BAJA: "Baja",
  MEDIA: "Media",
  ALTA: "Alta",
  CRITICA: "Crítica",
};

export const ETIQUETAS_IMPACTO: Record<string, string> = {
  BAJO: "Bajo",
  MEDIO: "Medio",
  ALTO: "Alto",
  CRITICO: "Crítico",
};

export type OpcionCatalogo = { id: string; etiqueta: string };
