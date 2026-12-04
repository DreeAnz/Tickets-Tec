-- =====================================================================
-- FASE 5: Consultas de verificación para el SQL Editor de Supabase
-- =====================================================================

-- 1) Promover cuentas de prueba a roles operativos
--    Reemplaza los correos por los creados con /signup.
UPDATE public.users
   SET role_id = (SELECT id FROM public.roles WHERE nombre = 'Gestor de Tickets')
 WHERE email = 'gestor@tecnm.mx';

UPDATE public.users
   SET role_id = (SELECT id FROM public.roles WHERE nombre = 'Técnico')
 WHERE email = 'tecnico@tecnm.mx';

SELECT u.email, r.nombre AS rol
  FROM public.users u
  JOIN public.roles r ON r.id = u.role_id
 WHERE u.email IN ('gestor@tecnm.mx', 'tecnico@tecnm.mx')
 ORDER BY u.email;

-- 2) Crear un ticket fresco para probar la consola (opcional, ejecutar una vez)
INSERT INTO public.tickets (
    id,
    solicitante_id,
    location_id,
    category_id,
    titulo,
    descripcion,
    service_type,
    urgencia,
    impacto,
    created_at,
    updated_at
)
SELECT
    gen_random_uuid(),
    u.id,
    (SELECT id FROM public.locations WHERE activo ORDER BY codigo LIMIT 1),
    (SELECT id FROM public.service_categories WHERE activo AND parent_id IS NOT NULL ORDER BY nombre LIMIT 1),
    '[PRUEBA FASE 5] Verificación de consultas ' || to_char(now(), 'YYYY-MM-DD HH24:MI'),
    'Ticket generado para validar asignación, cambio de estado e historial en la consola SPOC.',
    'INCIDENTE',
    'ALTA',
    'ALTO',
    now(),
    now()
  FROM public.users u
  JOIN public.roles r ON r.id = u.role_id
 WHERE u.activo
   AND r.nombre = 'Solicitante'
 LIMIT 1;

-- 3) Verificar folio, prioridad SLA y fecha límite generados por triggers
SELECT folio,
       status,
       sla_priority_id,
       fecha_limite,
       created_at
  FROM public.tickets
 ORDER BY created_at DESC
 LIMIT 5;

-- 4) Verificar asignación, estado, resuelto_at y cierre del último ticket
SELECT t.folio,
       t.status,
       t.resuelto_at,
       t.cerrado_at,
       t.fecha_limite,
       tecnico.nombre_completo AS tecnico,
       sp.nombre AS prioridad_sla
  FROM public.tickets t
  LEFT JOIN public.users tecnico ON tecnico.id = t.tecnico_id
  LEFT JOIN public.sla_priorities sp ON sp.id = t.sla_priority_id
 WHERE t.id = (SELECT id FROM public.tickets ORDER BY created_at DESC LIMIT 1);

-- 5) Verificar auditoría de cambios de estado del último ticket
SELECT h.estado_anterior,
       h.estado_nuevo,
       h.comentario,
       h.created_at,
       u.email AS registrado_por
  FROM public.status_history h
  JOIN public.users u ON u.id = h.cambiado_por
 WHERE h.ticket_id = (SELECT id FROM public.tickets ORDER BY created_at DESC LIMIT 1)
 ORDER BY h.created_at;

-- 6) Verificar los filtros de la bandeja (conteos por dimensión)
SELECT t.status::text AS valor, COUNT(*) AS total
  FROM public.tickets t
 GROUP BY t.status
 UNION ALL
SELECT c.nombre, COUNT(*)
  FROM public.tickets t
  JOIN public.service_categories c ON c.id = t.category_id
 GROUP BY c.nombre
 UNION ALL
SELECT sp.nombre, COUNT(*)
  FROM public.tickets t
  JOIN public.sla_priorities sp ON sp.id = t.sla_priority_id
 GROUP BY sp.nombre
 UNION ALL
SELECT l.nombre, COUNT(*)
  FROM public.tickets t
  JOIN public.locations l ON l.id = t.location_id
 GROUP BY l.nombre;
