const baseUrl = (process.env.BASE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  ""
);
const rutas = (process.env.RUTAS ?? "/,/login,/tickets,/admin")
  .split(",")
  .map((ruta) => ruta.trim())
  .filter(Boolean);
const concurrencia = Math.max(1, Number(process.env.CONCURRENCIA ?? 12));
const solicitudes = Math.max(1, Number(process.env.SOLICITUDES ?? 120));

const resultados = [];
let siguiente = 0;
const inicioTotal = performance.now();

async function trabajador() {
  while (true) {
    const indice = siguiente++;
    if (indice >= solicitudes) return;

    const ruta = rutas[indice % rutas.length];
    const inicio = performance.now();

    try {
      const respuesta = await fetch(`${baseUrl}${ruta}`, {
        redirect: "manual",
        headers: { "user-agent": "tecnm-tickets-estres" },
      });
      const cuerpo = await respuesta.arrayBuffer();
      const ms = performance.now() - inicio;
      resultados.push({
        ruta,
        estado: respuesta.status,
        ms,
        bytes: cuerpo.byteLength,
        ok: respuesta.status < 400,
      });
    } catch (error) {
      resultados.push({
        ruta,
        estado: 0,
        ms: performance.now() - inicio,
        bytes: 0,
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}

await Promise.all(
  Array.from({ length: concurrencia }, () => trabajador())
);

const duracion = (performance.now() - inicioTotal) / 1000;
const latencias = resultados.map((r) => r.ms).sort((a, b) => a - b);
const percentil = (q) =>
  latencias[Math.min(latencias.length - 1, Math.floor(q * latencias.length))] ??
  0;
const errores = resultados.filter((r) => !r.ok);
const totalBytes = resultados.reduce((suma, r) => suma + r.bytes, 0);

const porRuta = new Map();
for (const resultado of resultados) {
  const actual = porRuta.get(resultado.ruta) ?? {
    ruta: resultado.ruta,
    solicitudes: 0,
    errores: 0,
    ms: [],
  };
  actual.solicitudes += 1;
  if (!resultado.ok) actual.errores += 1;
  actual.ms.push(resultado.ms);
  porRuta.set(resultado.ruta, actual);
}

console.log(`URL: ${baseUrl}`);
console.log(
  `Solicitudes: ${resultados.length} · concurrencia: ${concurrencia} · duración: ${duracion.toFixed(2)} s · RPS: ${(resultados.length / duracion).toFixed(1)}`
);
console.log(
  `OK: ${resultados.length - errores.length} · errores: ${errores.length} · p50: ${percentil(0.5).toFixed(1)} ms · p95: ${percentil(0.95).toFixed(1)} ms · máx: ${(latencias.at(-1) ?? 0).toFixed(1)} ms`
);
console.log(`Tráfico: ${(totalBytes / 1024 / 1024).toFixed(2)} MiB`);

console.table(
  [...porRuta.values()].map((ruta) => {
    const ordenadas = ruta.ms.sort((a, b) => a - b);
    const p95 =
      ordenadas[
        Math.min(ordenadas.length - 1, Math.floor(0.95 * ordenadas.length))
      ] ?? 0;
    return {
      ruta: ruta.ruta,
      solicitudes: ruta.solicitudes,
      errores: ruta.errores,
      p95_ms: Number(p95.toFixed(1)),
    };
  })
);

if (errores.length > 0) {
  console.error("Primeros errores:");
  console.table(
    errores.slice(0, 5).map((error) => ({
      ruta: error.ruta,
      estado: error.estado,
      error: error.error ?? "HTTP >= 400",
    }))
  );
  process.exitCode = 1;
}
