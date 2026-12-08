# PANEL ADMIN WALKER TV

Panel web independiente para administrar WALKER TV. Esta primera entrega incluye la interfaz, el inicio de sesión con Supabase Auth y la comprobación del permiso de administrador.

## Requisitos

- Node.js 20 o superior
- Proyecto Supabase
- Usuario creado en Supabase Authentication y registrado en `public.admin_users`

## Configuración local

1. Copia `.env.example` como `.env.local`.
2. Completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con los valores de Supabase > Project Settings > API.
3. En SQL Editor ejecuta el contenido de `sql/admin-self-read-policy.sql`.
4. Desde esta carpeta ejecuta:

```bash
npm install
npm run dev
```

## Publicar en Vercel

- Importa el repositorio WALKER-TV.
- Configura Root Directory como `panel-admin`.
- Build Command: `npm run build`.
- Output Directory: `dist`.
- Añade las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en Project Settings > Environment Variables.
- Despliega el proyecto.

La clave anon/publishable puede estar en el frontend si Row Level Security está correctamente configurado. Nunca coloques una service_role key, contraseñas Xtream ni URLs M3U privadas en variables VITE_ ni en el código del navegador.

## Estado de esta entrega

- [x] Interfaz adaptable con estilo oscuro.
- [x] Inicio/cierre de sesión mediante Supabase Auth.
- [x] Verificación del usuario contra `public.admin_users`.
- [x] Vistas iniciales de resumen, códigos, contenido, dispositivos y configuración.
- [ ] Funciones backend seguras para crear, renovar y revocar activaciones.
- [ ] Almacenamiento cifrado de credenciales M3U/Xtream en servidor.
- [ ] API de activación y vinculación de dispositivos para la aplicación Electron.

Los módulos que aún no tienen backend se muestran como preparados, no como funciones activas.


## Activación manual y asignación de listas

Ejecuta en Supabase SQL Editor, en este orden, si todavía no lo hiciste:

1. `sql/activation-codes.sql`
2. `sql/content-sources.sql`
3. `sql/content-items.sql`
4. `sql/activation-list-assignment.sql`

Flujo de activación:

1. Abre WALKER TV en el dispositivo. La pantalla muestra un código de 10 caracteres.
2. Entra al panel y abre **Códigos de activación**.
3. Escribe el código manualmente.
4. Selecciona la lista activa (M3U o Xtream Codes) que quieres asignar a ese dispositivo.
5. Pulsa **Activar y asignar lista**. La app detecta el permiso y carga el catálogo de esa lista automáticamente.

Cada dispositivo puede tener una lista diferente. Si necesitas cambiar la lista asignada, vuelve a introducir el mismo código y elige otra lista. También puedes bloquear el dispositivo desde el panel. La app solo recibe los datos de catálogo; esta versión no reproduce transmisiones.
