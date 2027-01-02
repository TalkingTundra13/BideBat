// El token público de Mapbox (pk.…): el navegador lo necesita para pedir el mapa. Solo se da en la web de dev
export const ficha = env => new Response(JSON.stringify(env.MAPBOX ? { k: env.MAPBOX } : { error: 'Sin token' }), { status: env.MAPBOX ? 200 : 404, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
