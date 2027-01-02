import { PRUEBAS } from './rama.js';
// Historial de cambios. Al publicar algo que se note, se añade arriba. Con un 1 al final, solo se cuenta en la interfaz nueva.
const L = [
  ['1 de enero', [
    ...(PRUEBAS ? [['Ciudad de película', 'Sol y sombras de verdad, colores vivos y trazo de dibujo animado.', 1]] : []),
    ['Trackpad', 'Gira e inclina el mapa con dos dedos, y pellizca para acercar donde apuntas.', 1],
    ['Más fluido', 'El mapa pide mucho menos a la gráfica, sin quitar detalle.', 0],
    ['Qué bus es', 'Toca el número de un bus de Dbus: modelo, matrícula y desde cuándo circula.', 1],
    ['El Kursaal, animado', 'Dibujos de la ciudad en las pantallas grandes cuando no hay anuncios.', 1],
    ['Banners en el Kursaal', 'Las empresas también pueden poner una imagen en la pantalla alargada, quieta o en movimiento.', 0],
    ['El Kursaal suena', 'Acércate y oirás el vídeo, bajito. Se quita con un botón.', 0],
    ['Anúnciate en el Kursaal', 'Las empresas envían su vídeo desde Ajustes y eligen qué días sale.', 0],
    ['El marcador de la Real', 'Resultados de verdad en Anoeta, y fuegos azules y blancos con cada gol.', 1],
    ['Todos tus viajes', 'El historial de tus alquileres, por meses.', 0]]],
  ['31 de diciembre', [
    ['Nochevieja en el Kursaal', 'Cuenta atrás, fuegos hasta las seis y toda la ciudad de fiesta.', 1],
    ['Anoeta, por dentro y por fuera', 'Gradas, césped, marcadores y su piel iluminada.', 1],
    ['Menos tirones', 'Abre antes y se adapta a tu pantalla.', 0],
    ['Un Kursaal de verdad', 'Los dos cubos de vidrio, su terraza y su luz de noche.', 1],
    ['Gente más grande', 'Y quien coge una bici de verdad es uno más.', 1],
    ['La interfaz se mueve', 'Desliza la ficha a los lados para cambiar de modo y tira de las ventanas hacia abajo para cerrarlas.', 1],
    ['Gente nueva', 'Muñecos cabezones que saludan, bailan, tropiezan y se hacen selfis.', 1],
    ['Arreglos en el ordenador', 'El aviso de actualización y la lista de la izquierda.', 0],
    ['Interfaz nueva', 'Estilo cartoon minimalista, pestañas abajo y un solo menú.', 1],
    ['Novedades', 'Esta lista, con todo lo que va cambiando.', 0],
    ['Elige la hora del mapa', 'Una barra en Ajustes, de cuarto en cuarto de hora.', 0],
    ['La ropa va con la fecha', 'Navidad, Tamborrada y Semana Grande, sin elegir nada.', 0],
    ['Aviso de actualización', 'Cuando hay una versión nueva, sale un botón para recargar.', 0],
    ['Flash en el escáner', 'Un botón con un rayo para leer el código a oscuras.', 0],
    ['Casas por dentro', 'Acércate mucho a un edificio. De noche, la gente duerme.', 0],
    ['Lurraldebus renovado', 'Líneas de colores y buses en marcha según el horario.', 0],
    ['El tiempo, al detalle', 'Por horas, a varios días y en cualquier ciudad.', 0],
    ['¿A dónde vas?', 'Rutas que combinan bus, tren, bici y a pie.', 0],
    ['Una ciudad con vida', 'Gente, coches, veleros, terrazas y una noria.', 0],
    ['Castellano y euskera', 'Toda la app, también los nombres de las paradas.', 0]]],
  ['30 de diciembre', [
    ['Bicis y paradas en su sitio', 'Cada estación, donde está de verdad.', 0],
    ['Horarios', 'Todos los buses y trenes, con los tranvías y el funicular.', 0],
    ['Desbloquear bicis', 'Con tu cuenta, desde el móvil o el ordenador.', 0],
    ['Nace BideBat', 'La primera versión para instalar en el móvil.', 0]]],
];
export function novedades() {
  document.querySelector('#novedades')?.remove(); const beta = document.documentElement.classList.contains('r2'), h = document.createElement('section'); h.id = 'novedades'; h.className = 'hoja'; h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', 'Novedades');
  h.innerHTML = `<div class="card"><button class="x" data-x aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button><h2>Novedades</h2>${L.map(([d, c]) => `<h3>${d}</h3><ul>${c.filter(x => beta || !x[2]).map(([t, p]) => `<li><b>${t}</b><p>${p}</p></li>`).join('')}</ul>`).join('')}</div>`;
  h.onclick = e => { if (e.target === h || e.target.closest('[data-x]')) h.remove(); }; document.body.append(h);
}
