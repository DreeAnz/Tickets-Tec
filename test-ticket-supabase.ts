import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔌 Probando conexión a Supabase via Prisma...\n');

  try {
    const check = await prisma.$queryRaw`SELECT 1 AS ok`;
    console.log('✅ Conexión a BD exitosa:', check);
  } catch (e) {
    console.error('❌ Error de conexión:', e);
    process.exit(1);
  }

  console.log('\n📊 Verificando datos base...');
  const [roles, users, locations, categories, slas] = await Promise.all([
    prisma.role.count(),
    prisma.user.count(),
    prisma.location.count(),
    prisma.serviceCategory.count(),
    prisma.slaPriority.count(),
  ]);

  console.log(`   Roles: ${roles} | Usuarios: ${users} | Ubicaciones: ${locations} | Categorías: ${categories} | Prioridades SLA: ${slas}`);

  if (users === 0 || locations === 0 || categories === 0) {
    console.error('\n❌ Faltan datos base. Ejecuta primero: npm run db:seed');
    process.exit(1);
  }

  console.log('\n🎫 Creando ticket de prueba...');
  
  const solicitante = await prisma.user.findFirst({
    where: { activo: true },
    include: { role: true },
  });
  const location = await prisma.location.findFirst({ where: { activo: true } });
  const category = await prisma.serviceCategory.findFirst({ 
    where: { parentId: { not: null }, activo: true } 
  }) || await prisma.serviceCategory.findFirst({ where: { activo: true } });

  if (!solicitante || !location || !category) {
    console.error('❌ No se encontraron referencias necesarias');
    process.exit(1);
  }

  console.log(`   Solicitante: ${solicitante.nombreCompleto} (${solicitante.role.nombre})`);
  console.log(`   Ubicación: ${location.nombre}`);
  console.log(`   Categoría: ${category.nombre}`);

  const ticket = await prisma.ticket.create({
    data: {
      titulo: `[PRUEBA CONEXIÓN] ${new Date().toLocaleString('es-MX')}`,
      descripcion: 'Ticket creado automáticamente para validar conexión con Supabase y funcionamiento de triggers (folio + asignación SLA).',
      serviceType: 'INCIDENTE',
      urgencia: 'ALTA',
      impacto: 'ALTO',
      solicitanteId: solicitante.id,
      locationId: location.id,
      categoryId: category.id,
    },
    include: {
      slaPriority: true,
      solicitante: true,
      location: true,
      category: true,
    },
  });

  console.log('\n✅ Ticket creado exitosamente!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`Folio:        ${ticket.folio}`);
  console.log(`ID:           ${ticket.id}`);
  console.log(`Título:       ${ticket.titulo}`);
  console.log(`Estatus:      ${ticket.status}`);
  console.log(`Urgencia:     ${ticket.urgencia} | Impacto: ${ticket.impacto}`);
  console.log(`Prioridad SLA:${ticket.slaPriority ? ticket.slaPriority.nombre : 'NO ASIGNADA'}`);
  console.log(`Horas Resp.:  ${ticket.slaPriority?.horasRespuesta ?? 'N/A'}`);
  console.log(`Horas Resol.: ${ticket.slaPriority?.horasResolucion ?? 'N/A'}`);
  console.log(`Fecha límite: ${ticket.fechaLimite ? ticket.fechaLimite.toISOString() : 'NO CALCULADA'}`);
  console.log(`Creado:       ${ticket.createdAt.toISOString()}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  if (ticket.folio && ticket.slaPriorityId && ticket.fechaLimite) {
    console.log('\n🎉 VALIDACIÓN EXITOSA: Triggers FASE 2 funcionando correctamente');
    console.log('   - Folio autogenerado ✓');
    console.log('   - SLA asignado por matriz ✓');
    console.log('   - Fecha límite calculada ✓');
  } else {
    console.log('\n⚠️  ADVERTENCIA: Algunos campos no se poblaron automáticamente');
    console.log('   Verifica que los triggers de fase2_triggers.sql estén aplicados en Supabase');
  }
}

main()
  .catch((e) => {
    console.error('\n❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
