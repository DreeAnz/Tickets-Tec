export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const ESTADOS_TICKET = [
  "REGISTRADO",
  "TRABAJO_EN_CURSO",
  "SUSPENDIDO",
  "RESUELTO",
  "CERRADO",
] as const;

export type EstadoTicket = (typeof ESTADOS_TICKET)[number];

export const TRANSICIONES_ESTADO: Record<EstadoTicket, readonly EstadoTicket[]> = {
  REGISTRADO: ["TRABAJO_EN_CURSO"],
  TRABAJO_EN_CURSO: ["SUSPENDIDO", "RESUELTO"],
  SUSPENDIDO: ["TRABAJO_EN_CURSO", "RESUELTO"],
  RESUELTO: ["CERRADO"],
  CERRADO: [],
};

export type ResultadoGestion = {
  estatus: "inicial" | "ok" | "error";
  mensaje: string;
  ticketId?: string;
};

export const estadoInicialGestion: ResultadoGestion = {
  estatus: "inicial",
  mensaje: "",
};

export type TecnicoOpcion = {
  id: string;
  nombre: string;
  email: string;
};

export type FiltrosGestion = {
  estado: string;
  categoria: string;
  prioridad: string;
  ubicacion: string;
};
