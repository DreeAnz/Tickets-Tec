-- =====================================================================
-- FASE 6: Consultas de verificación CSAT y KPIs para Supabase SQL Editor
-- =====================================================================

-- 1) Encuestas registradas
SELECT s.created_at,
       t.folio,
       s.calificacion,
       s.comentario,
       u.email AS evaluador
  FROM public.satisfaction_surveys s
  JOIN public.tickets t ON t.id = s.ticket_id
  JOIN public.users u ON u.id = s.evaluador_id
 ORDER BY s.created_at DESC;

-- 2) CSAT promedio
SELECT COUNT(*) AS encuestas,
       ROUND(AVG(s.calificacion)::numeric, 2) AS csat_promedio,
       MIN(s.calificacion) AS minimo,
       MAX(s.calificacion) AS maximo
  FROM public.satisfaction_surveys s;

-- 3) Cumplimiento de SLA sobre tickets resueltos
WITH resueltos AS (
  SELECT resuelto_at, fecha_limite
    FROM public.tickets
   WHERE resuelto_at IS NOT NULL
     AND fecha_limite IS NOT NULL
)
SELECT COUNT(*) AS con_sla,
       COUNT(*) FILTER (WHERE resuelto_at <= fecha_limite) AS dentro_sla,
       ROUND(
         100.0 * COUNT(*) FILTER (WHERE resuelto_at <= fecha_limite)
         / NULLIF(COUNT(*), 0),
         2
       ) AS cumplimiento_pct
  FROM resueltos;

-- 4) MTTR en horas
SELECT COUNT(*) AS resueltos,
       ROUND(
         AVG(EXTRACT(EPOCH FROM (resuelto_at - created_at)) / 3600)::numeric,
         2
       ) AS mttr_horas
  FROM public.tickets
 WHERE resuelto_at IS NOT NULL;

-- 5) Tickets resueltos o cerrados sin encuesta
SELECT t.folio,
       t.status,
       t.resuelto_at,
       u.email AS solicitante
  FROM public.tickets t
  JOIN public.users u ON u.id = t.solicitante_id
  LEFT JOIN public.satisfaction_surveys s ON s.ticket_id = t.id
 WHERE t.status IN ('RESUELTO', 'CERRADO')
   AND s.id IS NULL
 ORDER BY t.resuelto_at DESC;
