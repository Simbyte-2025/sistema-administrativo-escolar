# Sistema Administrativo Escolar (SAE)

Aplicacion web de gestion escolar orientada a establecimientos chilenos, con foco actual en administracion de estudiantes, cursos, apoderados, importacion de planillas Excel y trazabilidad operativa.

## Estado del proyecto

El proyecto se encuentra en fase MVP funcional para pruebas locales.

Cobertura actual:
- autenticacion con roles
- gestion de estudiantes
- gestion de cursos
- gestion de apoderados
- importacion de planillas Excel desde `Base_Estudiantes`
- deteccion de duplicados exactos y duplicados con cambios
- actualizacion controlada de registros existentes
- auditoria basica

Alcance institucional actual:
- un curso por nivel
- niveles vigentes desde `Prekinder` hasta `Octavo`
- cursos demo de ensenanza media removidos de la configuracion activa

## Arquitectura

### Backend
- Node.js
- Express
- Sequelize
- SQLite
- JWT
- `xlsx` para lectura de planillas

### Frontend
- React 18
- TypeScript
- Vite
- TailwindCSS

## Estructura del repositorio

```text
appEscolarMinimax/
|-- sae-backend/
|   |-- src/
|   |-- uploads/
|   |-- sae.db
|   `-- package.json
|-- sae-frontend/
|   |-- src/
|   `-- package.json
|-- docs/
|   |-- DISENO.md
|   |-- INFORME_CIERRE_PROYECTO.md
|   |-- BITACORA_IMPLEMENTACION.md
|   `-- GITHUB_PUBLICACION.md
|-- CHANGELOG.md
|-- LICENSE
`-- .gitignore
```

## Ejecucion local

### Backend

```powershell
cd sae-backend
npm install
node server.js
```

Disponible en [http://127.0.0.1:3001/api/health](http://127.0.0.1:3001/api/health)

### Frontend

```powershell
cd sae-frontend
pnpm install
pnpm dev --host 127.0.0.1
```

Disponible en [http://127.0.0.1:5173](http://127.0.0.1:5173)

## Credenciales de prueba

| Rol | Usuario | Clave |
|---|---|---|
| Administrador | `admin` | `admin123` |
| Inspeccion | `inspector` | `inspector123` |
| Secretaria | `secretaria` | `secreta123` |
| Solo lectura | `lector` | `lector123` |

## Importacion escolar

Fuente principal actual:
- hoja `Base_Estudiantes` del libro Excel institucional

Capacidades implementadas:
- deteccion automatica de hoja fuente
- deteccion de fila de encabezados
- mapeo de columnas relevantes del Excel
- validacion de RUT chileno con DV
- parseo de fecha de nacimiento
- separacion de nombre completo
- creacion o resolucion automatica de cursos validos
- creacion de apoderados basicos
- conservacion de datos originales de planilla por fila

Reglas de duplicados:
- nunca duplicar un estudiante con el mismo `RUT + DV`
- omitir duplicados exactos
- detectar duplicados con cambios
- permitir decision de usuario para omitir o actualizar

## Documentacion formal

Documentos incluidos:
- [CHANGELOG.md](/Users/infer/Documents/Test1/appEscolarMinimax/CHANGELOG.md)
- [INFORME_CIERRE_PROYECTO.md](/Users/infer/Documents/Test1/appEscolarMinimax/docs/INFORME_CIERRE_PROYECTO.md)
- [BITACORA_IMPLEMENTACION.md](/Users/infer/Documents/Test1/appEscolarMinimax/docs/BITACORA_IMPLEMENTACION.md)
- [GITHUB_PUBLICACION.md](/Users/infer/Documents/Test1/appEscolarMinimax/docs/GITHUB_PUBLICACION.md)

## Licencia

ISC
