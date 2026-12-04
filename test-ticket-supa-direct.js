const { createClient } = require('@supabase/supabase-js');
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const c = createClient(url, key);

async function main() {
  console.log('🔌 Probando conexión con Supabase JS (service role)...');
  
  const { data: roles, error: re } = await c.from('roles').select('*').limit(1);
  if (re) { console.error('Error roles:', re); process.exit(1); }
  console.log('✅ Conexión OK. Roles:', roles?.length);

  // Buscar datos necesarios
  const [{ data: users }, { data: locations }, { data: cats }, { data: slas }] = await Promise.all([
    c.from('users').select('*').eq('activo', true).limit(1),
    c.from('locations').select('*').eq('activo', true).limit(1),
    c.from('service_categories').select('*').eq('activo', true).limit(1),
    c.from('sla_priorities').select('*').eq('activo', true).order('orden'),
  ]);

  console.log(`Users:${users?.length} Locations:${locations?.length} Cats:${cats?.length} SLAs:${slas?.length}`);
  
  if (!users?.length || !locations?.length || !cats?.length) {
    console.error('❌ Faltan datos base');
    process.exit(1);
  }

  console.log('\n🎫 Creando ticket...');
  const { data: ticket, error: te } = await c
    .from('tickets')
    .insert({
      titulo: `[PRUEBA SUPABASE-JS] ${new Date().toISOString()}`,
      descripcion: 'Validación directa con Supabase JS usando service role',
      service_type: 'INCIDENTE',
      urgencia: 'ALTA',
      impacto: 'ALTO',
      solicitante_id: users[0].id,
      location_id: locations[0].id,
      category_id: cats[0].id,
    })
    .select('*, sla_priorities(*), users!tickets_solicitante_id_fkey(*), locations(*), service_categories(*)')
    .single();

  if (te) {
    console.error('❌ Error creando ticket:', te);
    process.exit(1);
  }

  console.log('\n✅ Ticket creado!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`Folio:      ${ticket.folio}`);
  console.log(`ID:         ${ticket.id}`);
  console.log(`Status:     ${ticket.status}`);
  console.log(`Urgencia:   ${ticket.urgencia} / Impacto: ${ticket.impacto}`);
  console.log(`Prioridad:  ${ticket.sla_priorities?.nombre || 'N/A'}`);
  console.log(`Fecha límite: ${ticket.fecha_limite || 'N/A'}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
}

main().catch(e => { console.error('ERR', e); process.exit(1); });
