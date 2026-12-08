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


## Activación de dispositivos

1. Abre Supabase > SQL Editor y ejecuta `sql/activation-codes.sql`.
2. Espera a que Vercel despliegue la versión del panel que incluye **Códigos de activación**.
3. Abre la aplicación WALKER TV en Windows. La pantalla mostrará el código único de ese equipo.
4. Entra al panel con tu cuenta de administrador, abre **Códigos de activación** y pulsa **Activar** junto al código que te compartió el cliente.
5. La aplicación detectará la autorización automáticamente en unos segundos.

Cada código queda vinculado a la instalación que lo solicitó. Puedes bloquear un dispositivo desde el mismo panel. No compartas el identificador interno del dispositivo ni credenciales de Supabase.
