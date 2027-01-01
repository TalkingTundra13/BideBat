# BideBat

Bicis, buses y topos de San Sebastián en directo, en un mapa 3D. Es una web que se instala en Android y en iPhone como una app más. No es una app oficial.

## Dónde está

**https://beta.bidebat.pages.dev**

## Publicarla (una vez, gratis)

Necesita Cloudflare, porque los datos de Dbus y Euskotren no aceptan llamadas directas de una web.

1. Crea una cuenta en <https://dash.cloudflare.com>.
2. En **Workers & Pages**, crea un proyecto de **Pages** llamado `bidebat`, importando este repositorio de GitHub.
3. Deja `npm run build` como orden de compilación y `public` como carpeta de salida.
4. Queda publicada en `https://bidebat.pages.dev`. Cada cambio en `main` la actualiza sola.

`wrangler.jsonc` es la configuración de Pages (la web). `wrangler.worker.jsonc` es la del Worker suelto que guarda el objeto de control y redirige la dirección antigua; se publica con `npm run deploy:servidor`.

## Instalarla

- **Android:** abre la dirección en Chrome y pulsa **Instalar**.
- **iPhone:** ábrela en Safari, toca **Compartir** y luego **Añadir a pantalla de inicio**.

## Activar el desbloqueo de bicis (opcional)

En el Worker, **Settings → Variables and Secrets**, añade un valor de tipo **Secret**:

| Nombre | Valor |
|---|---|
| `BICIS_KEY` | La `x-api-key` que está en `Sources/API.swift` del repositorio privado de iOS |

Sin él, la app funciona igual, pero sin cuenta ni desbloqueo. **Nunca lo escribas en este repositorio.**

Con el secreto puesto, **cualquiera** que abra la web puede entrar con su cuenta: su contraseña pasa por tu Worker (no se guarda) y sus peticiones usan esa clave, que el servicio podría bloquear.

La sesión se guarda en una cookie que la página no puede leer. Dura 30 días desde la última vez que se abre la app, salvo que el servicio la caduque antes. Cada desbloqueo pide confirmación y nunca se repite solo, porque empieza un alquiler de pago.

## Panel del dueño y modo mantenimiento (opcional)

El dueño tiene una cuenta propia, solo de BideBat, que no se envía al servicio de bicis. Con ella, en **Cuenta → Panel de control** se puede poner la app en mantenimiento, pausar el desbloqueo y cerrar todas las sesiones. Lo comprueba el servidor y pide la contraseña cada media hora. Necesita dos secretos:

- `ADMIN_SECRETO`: 32 caracteres o más, al azar.
- `ADMIN_ACTIVA`: `caducidad_en_ms.huella`, con la huella HMAC-SHA256 de `activa:CÓDIGO` (clave: `ADMIN_SECRETO`). El dueño fija su correo y su contraseña, una sola vez, en `/activar#CÓDIGO`.

## Lo que una web no puede hacer

- La notificación de seguimiento se actualiza mientras el móvil mantiene viva la app. Al bloquearlo, Android la frena y el iPhone la para.
- No hay Actividad en directo ni Isla Dinámica.

## Carpetas

- `src/`: el código. `src/mapa/` es el mapa 3D ya compilado.
- `public/`: lo que se publica. Se genera con `npm run build`.
- `anuncios.js` y `anuncios-guarda.js`: las solicitudes de `/anunciate`. Con el secreto `RESEND_KEY` (de resend.com) en el proyecto de Pages, avisan por correo de cada solicitud nueva.
- `dev.js` y `dev-guarda.js`: la web de la rama `dev` pide un código. Se elige con un enlace de un solo uso (`DEV_ACTIVA`, en el entorno de vistas previas).
- `worker.js`, `bicis.js` y `control.js`: el servidor.

## Datos

GBFS de las bicis de San Sebastián, Open Data Euskadi (Dbus, Euskotren y Lurraldebus), © colaboradores de OpenStreetMap y Open-Meteo.
