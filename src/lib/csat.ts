export const CALIFICACIONES_CSAT = [1, 2, 3, 4, 5] as const;

export type CalificacionCsat = (typeof CALIFICACIONES_CSAT)[number];

export type EncuestaState = {
  estatus: "inicial" | "ok" | "error";
  mensaje: string;
  ticketId?: string;
};

export const estadoInicialEncuesta: EncuestaState = {
  estatus: "inicial",
  mensaje: "",
};

export const COMENTARIO_MAX = 1000;
