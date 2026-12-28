# Mapa de Oportunidades con IA

Aplicación web pública en **HTML, CSS y JavaScript** conectada a **Supabase** para publicar, descubrir y votar oportunidades de negocio con inteligencia artificial detectadas en distintas ciudades.

## Funcionalidades

- **Tablero 100 % público y compartido:** todas las oportunidades se leen y guardan directamente en Supabase (sin almacenamiento local).
- **Publicación de oportunidades** con nombre, ciudad, país, problema, solución con IA, categoría y potencial.
- **Filtros dinámicos** por país, ciudad, categoría y ordenación por fecha o número de *likes*.
- **Likes persistentes** con actualización atómica en Supabase mediante función RPC (`increment_opportunity_likes`) y recarga automática del listado.

## Estructura del proyecto

- `index.html`: interfaz principal (formulario de publicación, métricas, filtros y tarjetas).
- `styles.css`: estilos responsivos.
- `app.js`: conexión con Supabase (`@supabase/supabase-js`), consultas, inserciones y gestión de *likes*.

## Cómo ejecutarla en local

```bash
python3 -m http.server 8765
```

Abre `http://localhost:8765` en tu navegador. Para comprobar que los datos son compartidos, abre una segunda ventana en modo incógnito, publica una oportunidad en una ventana y pulsa **Actualizar** en la otra.
