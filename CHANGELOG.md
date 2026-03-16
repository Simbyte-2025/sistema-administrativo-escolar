# Changelog

Todos los cambios relevantes del proyecto se registran en este archivo.

El formato sigue una estructura simple por fecha y estado real del proyecto.

## [2026-03-16] - Integracion escolar, estabilizacion y formalizacion

### Agregado
- Importacion estructurada de planilla escolar basada en la hoja `Base_Estudiantes`.
- Deteccion automatica de fila de encabezados en el Excel.
- Mapeo de columnas relevantes del archivo institucional.
- Persistencia de `codigoAlumno`, `antecedentesSalud` y `datosPlanilla` en estudiantes.
- Creacion de apoderados basicos desde la planilla.
- Vista previa de importacion con cursos detectados y resumen de duplicados.
- Flujo de decision para duplicados con cambios: omitir o actualizar.
- Documentacion formal de cierre, bitacora e instrucciones para publicacion en GitHub.

### Cambiado
- Reemplazo del uso efectivo de cliente demo por llamadas reales al backend.
- Centralizacion de la importacion productiva en backend.
- Ajuste de CORS para `localhost` y `127.0.0.1`.
- Estabilizacion del arranque del backend usando `sequelize.sync()` sin `alter: true`.
- Normalizacion del manejo de cursos institucionales: solo `Prekinder` a `Octavo`.
- Limpieza automatica de cursos demo de ensenanza media existentes en la base local.
- Mejora de la salida visual y operacional del flujo de importacion.

### Corregido
- Error de login por CORS.
- Base inicial sin usuarios activos para pruebas.
- Visualizacion inconsistente de RUT cuando no se concatenaba el DV.
- Error de compilacion JSX en `ImportPage.tsx`.
- Riesgo de interpretar cursos `medio` como cursos `basicos` al inferir niveles.

### Verificado
- Backend local operativo.
- Frontend local operativo.
- Login con `admin / admin123`.
- Endpoint de niveles retornando solo niveles institucionales validos.
- Cursos demo de media eliminados de la base local sin afectar estudiantes activos.
