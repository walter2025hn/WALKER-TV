# WALKER TV

Prototipo de aplicación de escritorio para Windows con una interfaz inspirada en plataformas de streaming.

## Incluye
- Inicio con portada y filas de contenido.
- Catálogos de películas y series.
- TV en vivo de demostración.
- Búsqueda, fichas y favoritos guardados localmente.
- Datos ficticios: todavía no incluye reproducción ni conexión Xtream Codes.

## Requisitos
Instala Node.js LTS y npm.

## Ejecutar
```bash
npm install
npm start
```

## Crear instalador de Windows
```bash
npm run dist
```
El instalador se genera en `release`. Las imágenes de demostración requieren Internet.


## Activación por código

La aplicación de Windows muestra un código único por dispositivo. El administrador lo autoriza desde el panel WALKER TV, en **Códigos de activación**. El equipo consulta el estado automáticamente y entra cuando se activa. Para habilitar el servicio, ejecuta primero `panel-admin/sql/activation-codes.sql` en Supabase SQL Editor y espera el despliegue del panel.
