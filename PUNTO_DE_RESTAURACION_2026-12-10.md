# Punto de restauración — ELIZUR SANZ STUDIO
**Fecha:** 10 de diciembre de 2026

## Estado exacto del proyecto

### Repositorio
- GitHub: https://github.com/eduardoalcatraz/elizur-sanz-studio
- Sitio publicado: https://elizur-sanz-studio.eduardo-alcatraz.workers.dev/
- Hosting: Cloudflare Workers/Assets.
- El repositorio contiene `index.html`, `app.js`, `styles.css`, `wrangler.jsonc` y `README.md`.

### Cambios realizados hoy
- Se añadió en `index.html` la librería oficial `supabase-js@2` desde jsDelivr, antes de cargar `app.js`.
- Se actualizó `app.js` para inicializar el cliente de Supabase con el Project URL del proyecto y la Publishable Key proporcionada por el usuario.
- El cliente se expone como `window.elizurSupabase` para que los siguientes módulos de reservas y administración puedan reutilizarlo.
- Se añadió una consulta inicial de prueba a `services`: `select("id").limit(1)`.
- Si la consulta funciona, la consola muestra: `Conexión con Supabase establecida. Consulta de services correcta.`
- Si falla, el código muestra en consola el error devuelto por Supabase.
- Se mantuvo el año dinámico del pie de página y el desplazamiento suave de los enlaces.

### Últimos commits
- `app.js`: 9f481af628b07e41ae8e5e0255451138fa33bc75
- `index.html`: 8b79a0aa2120f556211759827c1f6326ec66c784

### Pendiente inmediato al retomar
1. Abrir el sitio publicado.
2. Presionar F12 y abrir la pestaña Console.
3. Comprobar si aparece el mensaje de conexión exitosa.
4. Si aparece un error, copiarlo y corregirlo antes de seguir.
5. Si funciona, continuar con la lectura y visualización del catálogo real de servicios desde Supabase.

### Lo que todavía NO está implementado
- No se ha conectado ni probado el formulario de reservaciones.
- No se ha implementado el flujo de creación de citas desde la web.
- No se ha construido el panel administrativo desde el frontend.
- No se han integrado recordatorios de WhatsApp; quedaron aplazados para una fase futura.

### Arquitectura y reglas ya definidas anteriormente
- Supabase contiene las tablas `admin_users`, `services`, `appointments` y `appointment_services`, con RLS habilitado.
- La función `create_appointment` es SECURITY DEFINER y recibe servicios, datos del cliente, fecha, hora, nota opcional y cantidades.
- Los horarios del estudio son todos los días de 09:00 a 19:00, zona `America/Mexico_City`.
- Las solicitudes bloquean el horario desde que se envían; estado inicial `pending`; las citas `pending` y `confirmed` impiden solapamientos.
- La clave de navegador es una Publishable Key, apropiada para uso público; nunca agregar `service_role` ni claves `secret` al frontend.
- La seguridad de acceso debe depender de políticas RLS revisadas y correctamente configuradas.

## Instrucción para continuar
Retomar desde la verificación de la consola del navegador. No rehacer la configuración de Supabase ni sobrescribir los archivos actuales. Primero confirmar el resultado de la prueba de conexión y continuar desde ahí.
