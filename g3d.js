// La clave de Google para las teselas 3D. Solo se da en la web de dev, que ya ha pedido el código. El navegador la necesita para pedirlas: conviene que en Google Cloud
// esté limitada a la Map Tiles API y a esa dirección, y con un tope de gasto.
export const g3d = env => new Response(JSON.stringify(env.GOOGLE_3D ? { k: env.GOOGLE_3D } : { error: 'Sin clave' }), { status: env.GOOGLE_3D ? 200 : 404, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
