# Sistema Administrativo Escolar — Diseño y Spec

## 1. Visión General del Proyecto

**Nombre del Sistema:** Sistema Administrativo Escolar (SAE)
**Tipo de Aplicación:** WebApp interna para administración escolar
**Usuario Objetivo:** Personal administrativo de escuelas en Chile (secretaría, inspectoría, dirección)
**Alcance:** MVP con gestión de estudiantes, importación/exportación, generación de certificados y auditoria básica

### 1.1 Propósito y Objetivos

El presente documento establece las especificaciones técnicas y funcionales para el desarrollo de un sistema administrativo escolar interno, diseñado para gestionar la información de estudiantes matriculados en instituciones educativas chilenas. El sistema busca optimizar los procesos de registro, seguimiento y generación de documentación oficial, reduciendo la carga administrativa manual y minimizando errores en el manejo de datos sensibles de menores de edad.

Los objetivos específicos del proyecto incluyen: facilitar la gestión centralizada de registros estudiantiles con información completa incluyendo datos personales, académicos y de contacto; proporcionar herramientas de importación masiva desde planillas electrónicas para migración de datos existentes; habilitar la exportación de información en múltiples formatos para reportes y transferencias; automatizar la generación de certificados oficiales mediante plantillas editables; y garantizar la seguridad de la información mediante un sistema de autenticación robusto con control de acceso basado en roles y auditoría completa de todas las operaciones.

### 1.2 Contexto Operacional

El sistema será utilizado en un entorno de oficina administrativa escolar, con acceso desde navegadores web modernos en equipos de escritorio y dispositivos móviles. Dado que el sistema manejara información sensible de estudiantes menores de edad, se implementaran politicas estrictas de seguridad incluyendo cifrado de datos en reposo y en transito, control de acceso granular segun roles predefinidos, y registro completo de todas las modificaciones para cumplimiento de normativas de proteccion de datos personales aplicables en Chile.

---

## 2. Arquitectura del Sistema

### 2.1 Arquitectura General

El sistema seguira una arquitectura cliente-servidor tradicional, separada en dos capas principales: backend y frontend. Esta division permite el desarrollo independiente de cada capa, facilita el mantenimiento y permite escalar cada componente segun las necesidades futuras. La comunicacion entre ambas capas se realizara mediante una API RESTful basada en JSON, siguiendo principios de diseño干净的 que facilitan el consumo desde cualquier cliente HTTP.

El backend estara construido sobre Node.js con el framework Express, seleccionado por su amplia compatibilidad con librerias de parseo de Excel, generación de PDFs y manejo de bases de datos relacionales. Para el almacenamiento de datos se utilizara SQLite en la versión MVP, con una arquitectura que permita migrar facilmente a PostgreSQL en fases posteriores sin cambios significativos en el código de la aplicación. La elección de SQLite permite un despliegue inicial rapido y sin dependencias externas complejas, mientras se valida el producto con usuarios reales.

El frontend se desarrollara con React utilizando Vite como herramienta de construcción, lo que garantiza tiempos de desarrollo rapidos y bundles optimizados. El diseño de la interfaz seguira principios de usabilidad para aplicaciones administrativas, priorizando la eficiencia en tareas repetitivas como la entrada de datos y la búsqueda de registros. Se utilizara TailwindCSS para los estilos, permitiendo prototipado rápido y consistencia visual en toda la aplicación.

### 2.2 Stack Tecnológico Detallado

La selección del stack tecnológico responde a criterios de productividad de desarrollo, madurez del ecosistema, disponibilidad de documentación y facilidad de contratación de profesionales para mantenimiento futuro. A continuación se detallan los componentes principales con sus justificaciones específicas.

Para el backend, Node.js version 18 o superior proporcionara un entorno de ejecución moderno con soporte a características recientes de JavaScript y excelente rendimiento para aplicaciones de E/S intensivo como las nuestras. Express como framework web ofrecera una capa de abstracción sobre el servidor HTTP nativo, facilitando el manejo de rutas, middlewares y errores de manera estructurada. Sequelize actuara como ORM para-abstracción de la base de datos, permitiendo cambiar entre SQLite y PostgreSQL con minima modificación de código. Para la autenticación se utilizara jsonwebtoken (JWT) para manejo de sesiones stateless, combinado con bcrypt para hasheo de contraseñas. La validación de datos se realizara con Joi, que permite definir esquemas declarativos reutilizables. El parseo de archivos Excel utilizara la librería xlsx (SheetJS), estándar de la industria para manipulación de archivos Office. Finalmente, Puppeteer permitirá la generación de PDFs mediante renderizado de HTML, permitiendo plantillas visuales complejas para certificados.

En el frontend, React 18 proporcionara un modelo de componentes reactivos que facilita la construcción de interfaces dinamicas con estado. Vite como bundler ofrecera tiempos de desarrollo instantaneos mediante HMR (Hot Module Replacement) y build optimizado para producción. TailwindCSS permitira estilos utility-first sin escribir CSS personalizado, acelerando el desarrollo de interfaces consistentes. React Router gestionara la navegación SPA (Single Page Application) sin recargas de pagina. Para gestión de estado global se utilizara Context API de React, suficiente para las necesidades del MVP sin complejidad adicional de Redux. Axios sera el cliente HTTP para consumir la API del backend. Finalmente, React Hook Form facilitara el manejo de formularios con validación integrada.

### 2.3 Estructura de Directorios

```
/workspace/sae-backend/
├── src/
│   ├── config/           # Configuración de base de datos, auth, etc.
│   ├── controllers/       # Controladores de la API
│   ├── middleware/       # Middlewares de autenticación, validación, errores
│   ├── models/            # Modelos de Sequelize
│   ├── routes/            # Definición de rutas de la API
│   ├── services/          # Lógica de negocio (import, export, pdf)
│   ├── utils/             # Utilidades (validación RUT, formateo)
│   └── app.js             # Punto de entrada de Express
├── migrations/            # Migraciones de base de datos
├── seeds/                 # Datos de ejemplo
├── uploads/               # Archivos subidos temporalmente
├── .env                   # Variables de entorno
├── package.json
└── server.js              # Script de inicio

/workspace/sae-frontend/
├── src/
│   ├── components/        # Componentes reutilizables
│   ├── pages/             # Páginas de la aplicación
│   ├── hooks/             # Custom hooks
│   ├── services/          # Llamadas a la API
│   ├── context/           # Contextos de React (Auth)
│   ├── utils/             # Utilidades frontend
│   ├── App.jsx            # Componente principal
│   └── main.jsx           # Punto de entrada
├── public/                # Assets estáticos
├── index.html
├── vite.config.js
├── tailwind.config.js
└── package.json
```

---

## 3. Modelo de Datos

### 3.1 Entidades Principales

El modelo de datos se ha diseñado para representar la realidad operativa de una escuela chilena, considerando las relaciones entre estudiantes, cursos, apoderados y los registros históricos necesarios para auditoría y seguimiento académico. Cada entidad incluye campos de timestamp automáticos para trazabilidad completa.

#### 3.1.1 Estudiante (Students)

La entidad Estudiante representa el registro central del sistema, conteniendo toda la información personal, académica y de contacto necesaria para la gestión escolar. El identificador principal será el RUN (Rol Único Nacional) chileno, que es único e inmutable para cada persona, combinado con un ID interno secuencial para relaciones internas.

Los campos definidos incluyen: id (UUID interno), run (RUN del estudiante, único, formato 12.345.678-5), dv (digito verificador, calculado automaticamente), nombres (string, requerido), apellidoPaterno (string, requerido), apellidoMaterno (string), fechaNacimiento (date, requerido), genero (enum: Masculino, Femenino, Otro), domicilio (string), comuna (string), region (string), telefono (string), email (string), cursoId (foreign key, requerido), estado (enum: activo, retirado, egresado, con observaciones), observaciones (text), fechaMatricula (date), fechaRetiro (date, nullable), createdAt, updatedAt.

La relación con Curso es muchos a uno: cada estudiante pertenece a un curso, pero un curso puede tener muchos estudiantes. Esta relación se gestionara mediante clave foránea en la tabla de estudiantes apuntando al curso correspondiente.

#### 3.1.2 Curso (Courses)

La entidad Curso representa la unidad organizativa básica para la gestión académica, correspondiente a los niveles educativos chilenos desde primero básico hasta cuarto medio. Cada curso tiene un nivel, un año académico y una letra o número de división.

Los campos definidos incluyen: id (UUID), nombre (string, requerido, ejemplo: "Primero Básico A"), nivel (enum: Prekinder, Kinder, Primero, Segundo, Tercero, Cuarto, Quinto, Sexto, Séptimo, PrimeroMedio, SegundoMedio, TerceroMedio, CuartoMedio), año (integer, requerido, ejemplo: 2024), letra (string, ejemplo: "A"), profesorJefe (string), capacidad (integer), estado (enum: activo, inactivo, cerrado), createdAt, updatedAt.

Un curso puede tener muchos estudiantes (relación uno a muchos), un apoderado principal y un apoderado suplente (relaciones definidas en la tabla de estudiantes).

#### 3.1.3 Apoderado (Guardians)

La entidad Apoderado representa a los padres, madres o tutores legales de los estudiantes, que son los contactos oficiales para comunicación escola-familia. Un estudiante puede tener múltiples apoderados, aunque típicamente tendrá uno principal y opcionalmente un suplente.

Los campos definidos incluyen: id (UUID), run (RUN del apoderado), dv, nombres (string, requerido), apellidoPaterno (string, requerido), apellidoMaterno (string), parentesco (enum: padre, madre, tutorLegal, otro), telefono (string, requerido), email (string), direccion (string), ocupacion (string), createdAt, updatedAt.

La relación con Estudiante es muchos a muchos: un apoderado puede tener múltiples hijos en el establecimiento. Esta relación se gestiona mediante una tabla pivote estudianteApoderado que incluye el campo esPrincipal (boolean) para identificar al apoderado de contacto prioritario.

#### 3.1.4 Contacto de Emergencia (EmergencyContacts)

La entidad Contacto de Emergencia almacena contactos adicionales para situaciones que requieran comunicación urgente cuando los apoderados no estén disponibles.

Los campos definidos incluyen: id (UUID), estudianteId (foreign key), nombres (string, requerido), apellidoPaterno (string), telefono (string, requerido), parentesco (string), prioridad (enum: 1, 2, 3), createdAt, updatedAt.

#### 3.1.5 Usuario (Users)

La entidad Usuario representa las cuentas de acceso al sistema, cada una asociada a un rol específico que determina los permisos disponibles.

Los campos definidos incluyen: id (UUID), username (string, único, requerido), password (string, hasheada), nombres (string, requerido), apellidos (string), rol (enum: admin, inspeccion, secretaria, sololectura), email (string), ultimoAcceso (datetime), activo (boolean), createdAt, updatedAt.

#### 3.1.6 Auditoria (AuditLogs)

La entidad Auditoria registra todas las operaciones que modifican datos en el sistema, permitiendo reconstruir el historial de cambios y detectar uso indebido.

Los campos definidos incluyen: id (UUID), usuarioId (foreign key), accion (enum: CREATE, UPDATE, DELETE, LOGIN, LOGOUT, EXPORT, IMPORT), entidad (string, ejemplo: "estudiante"), entidadId (UUID del registro afectado), datosAnteriores (JSON, nullable), datosNuevos (JSON, nullable), ip (string), userAgent (string), createdAt.

#### 3.1.7 PlantillaCertificado (CertificateTemplates)

La entidad PlantillaCertificado almacena las plantillas utilizadas para generar certificados oficiales, permitiendo versionado y edición sin modificar el código.

Los campos definidos incluyen: id (UUID), nombre (string, requerido, ejemplo: "Certificado de Alumno Regular"), tipo (enum: alumnoRegular, concentracionNotas, conducta, otros), contenidoHtml (text, requerido), variables (JSON, array de nombres de variables disponibles), version (integer), activa (boolean), createdAt, updatedAt.

### 3.2 Diagrama de Relaciones

La siguiente descripción textual representa las relaciones entre entidades del modelo de datos:

Estudiante (1,n) ———< (n,1) Curso: Cada estudiante pertenece a un curso, cada curso tiene muchos estudiantes.

Estudiante (1,n) ———< (n,n) Apoderado: Relación muchos a muchos con tabla pivote EstudianteApoderado.

Estudiante (1,n) ———< (n,1) ContactoEmergencia: Un estudiante puede tener múltiples contactos de emergencia.

Usuario (1,n) ———< (n,1) Auditoria: Cada acción de auditoría está asociada a un usuario.

Estudiante (1,n) ———< (n,1) Auditoria: Registro de cambios en estudiantes.

---

## 4. Diseño de API REST

### 4.1 Convenciones de Diseño

La API seguira principios RESTful con las siguientes convenciones: recursos en plural (students, courses, guardians), metodos HTTP estándar (GET para lectura, POST para creación, PUT/PATCH para actualización, DELETE para eliminación), códigos de estado HTTP apropiados (200 OK, 201 Created, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 500 Internal Server Error), paginación en endpoints de colección mediante query parameters page y limit, filtrado mediante query parameters que correspondan a campos de la entidad, y autenticación mediante header Authorization con token JWT.

### 4.2 Endpoints Principales

#### Autenticación

POST /api/auth/login: Iniciar sesión con username y password. Retorna token JWT.

POST /api/auth/logout: Cerrar sesión (registra auditoría).

GET /api/auth/me: Obtener información del usuario actual.

#### Estudiantes

GET /api/students: Listar estudiantes con paginación y filtros (curso, estado, búsqueda por nombre/RUN).

GET /api/students/:id: Obtener detalle de un estudiante.

POST /api/students: Crear nuevo estudiante.

PUT /api/students/:id: Actualizar estudiante.

DELETE /api/students/:id: Eliminar estudiante (soft delete cambiando estado).

GET /api/students/:id/documentos: Listar documentos generados para el estudiante.

POST /api/students/:id/certificados: Generar certificado para el estudiante.

#### Cursos

GET /api/courses: Listar cursos (por año activo por defecto).

GET /api/courses/:id: Obtener detalle de curso con lista de estudiantes.

GET /api/courses/:id/estudiantes: Listar estudiantes de un curso específico.

POST /api/courses: Crear nuevo curso.

PUT /api/courses/:id: Actualizar curso.

DELETE /api/courses/:id: Eliminar curso.

#### Apoderados

GET /api/guardians: Listar apoderados.

GET /api/guardians/:id: Obtener detalle con lista de estudiantes asociados.

POST /api/guardians: Crear nuevo apoderado.

PUT /api/guardians/:id: Actualizar apoderado.

DELETE /api/guardians/:id: Eliminar apoderado.

POST /api/guardians/:id/vincular: Vincular a estudiante(s).

POST /api/guardians/:id/desvincular: Desvincular de estudiante(s).

#### Importación/Exportación

POST /api/import/preview: Subir archivo y previsualizar datos antes de importar.

POST /api/import/ejecutar: Ejecutar importación con datos validados.

GET /api/export/curso/:id: Exportar estudiantes de un curso a Excel.

GET /api/export/estudiante/:id: Exportar ficha individual a Excel/PDF.

GET /api/export/plantilla: Descargar plantilla de importación en blanco.

#### Certificados

GET /api/certificados/plantillas: Listar plantillas disponibles.

POST /api/certificados/generar: Generar certificado en PDF.

GET /api/certificados/historial: Listar certificados generados.

#### Auditoría

GET /api/audit: Listar registros de auditoría (solo admin).

GET /api/audit/estudiante/:id: Historial de cambios de un estudiante.

#### Utilidades

GET /api/utilidades/enlaces: Listar enlaces a trámites ministeriales.

GET /api/utilidades/validar-rut/:rut: Validar formato de RUT chileno.

---

## 5. Diseño de Interfaz de Usuario

### 5.1 Principios de Diseño

La interfaz seguira principios de diseño enfocados en eficiencia administrativa: prioridad a la información mas utilizada en la parte superior de cada vista, formularios con etiquetas claras y validación en tiempo real, tablas con ordenamiento y filtrado para manejo de grandes volúmenes de datos, feedback visual inmediato para todas las acciones del usuario, y consistencia en navegación y patrones de interacción en toda la aplicación.

### 5.2 Estructura de Navegación

La aplicación tendra una estructura de navegación basada en un menu lateral colapsable con las siguientes secciones principales: Dashboard (vista general con indicadores clave), Estudiantes (CRUD y búsqueda), Cursos (gestión de cursos ylistados), Apoderados (gestión de contactos), Importar (asistente de importación masiva), Exportar (exportación de datos), Certificados (generación de documentos), Configuración (solo admin: usuarios, plantillas), Auditoría (solo admin: logs del sistema).

### 5.3 Vistas Principales

#### 5.3.1 Dashboard

El dashboard mostrara indicadores clave del sistema: total de estudiantes activos, estudiantes por estado (activos, retirados, egresados), distribución por nivel/curso, últimos movimientos registrados, y accesos recientes. Esta vista proporcionara una visión rápida del estado actual del establecimiento.

#### 5.3.2 Lista de Estudiantes

La vista de lista de estudiantes presentara una tabla con paginación conteniendo RUN, nombre completo, curso actual, estado, telefono y acciones (ver, editar, eliminar). Incluira filtros por curso (dropdown), por estado (dropdown), y búsqueda por nombre o RUN (input de texto). Podra ordenarse por cualquier columna haciendo click en el encabezado.

#### 5.3.3 Perfil de Estudiante

La vista de perfil individual presentara la información completa del estudiante organizada en pestañas: Datos Personales (información básica), Apoderados (lista de contactos vinculados), Documentos (certificados generados), e Historial (cambios realizados). Esta organización permite acceso rapido a cada tipo de información sin sobrecargar la vista.

#### 5.3.4 Vista de Curso

La vista de curso mostrara la información del curso (nivel, año, profesor jefe) junto con la lista de estudiantes inscritos, permitiendo exportar el curso completo a Excel o generar certificados en lote para todos los estudiantes.

#### 5.3.5 Asistente de Importación

El asistente de importación guiara al usuario en tres pasos: Selección de archivo (arrastrar o buscar archivo Excel/CSV), Mapeo de columnas (asignar columnas del archivo a campos del sistema, con detección automática de coincidencias), y Validación y confirmación (mostrar预览 de datos a importar, errores encontrados, y opción de corregir o proceder).

### 5.4 Diseño Visual

El diseño visual utilizara una paleta de colores profesional adecuada para entorno educativo: color primario azul institucional (ejemplo: #1E40AF), color secundario gris oscuro para textos y elementos de navegación, colores de estado para indicadores visuales (verde para activos, rojo para errores, amarillo para advertencias), y tipografía clara y legible (sans-serif, tamaño mínimo 14px para contenido).

---

## 6. Seguridad y Permisos

### 6.1 Sistema de Roles

El sistema implementara cuatro roles con permisos específicos:

**Admin**: Acceso completo a todas las funcionalidades incluyendo gestión de usuarios, configuración del sistema, acceso a logs de auditoría, y todas las operaciones CRUD sobre todas las entidades.

**Inspectoría**: Acceso a gestión de estudiantes (CRUD completo), cursos, génération de certificados, importación/exportación, y lectura de auditoría (sin poder eliminar registros).

**Secretaría**: Acceso a gestión de estudiantes (enfocado en registro y actualización), generación de certificados, importación/exportación de datos, sin acceso a configuración de usuarios ni eliminación de registros.

**Solo Lectura**: Acceso exclusivo a visualización de datos, sin capacidad de modificación ni exportación.

### 6.2 Autenticación

La autenticación utilizara JWT (JSON Web Token) con las siguientes características: token con expiración de 8 horas, almacenamiento en memoria del cliente (no en localStorage por seguridad), refresh token no implementado en MVP (requiere re-login), y bloqueo de cuenta después de 5 intentos fallidos (configurable).

### 6.3 Auditoría

Todas las operaciones de modificación (CREATE, UPDATE, DELETE) generaran un registro de auditoría automáticament, incluyendo usuario responsable, timestamp preciso, datos anteriores y nuevos, dirección IP y user agent. Los registros de auditoría seran inmutables (no se pueden modificar ni eliminar) y solo accesibles para usuarios con rol admin.

---

## 7. Supuestos y Decisiones Técnicas

### 7.1 Supuestos del Proyecto

Para el desarrollo del MVP se asumen los siguientes supuestos operativos que guían las decisiones de implementación: el sistema se ejecutara en un único establecimiento educativo (no multi-tenancy), el número de estudiantes no excedera 5000 registros en el MVP, no se requiere integración con sistemas ministeriales (SIGE, SAE) mas alla de enlaces externos, los certificados no requeriran firma electrónica avanzada (solo generación de documento PDF), la aplicación se ejecutara en una red interna o con acceso controlado via VPN, y el idioma principal sera español chileno con formatos de fecha dd/mm/aaaa.

### 7.2 Decisiones Técnicas Documentadas

**SQLite vs PostgreSQL**: Se selecciona SQLite por simplicidad de despliegue en fase MVP. La migración a PostgreSQL requerira cambiar la configuración de conexión en el archivo de environment y ejecutar migraciones equivalentes. El ORM Sequelize permitira este cambio con mínimo impacto en código.

**Validación de RUT**: Se implementara algoritmo validador de RUT chileno en el backend. El frontend mostrara el campo de RUN con formato automático (separadores de miles y guión) pero enviara el RUT sin formato al backend para validación.

**Generación de PDFs**: Se utilizara Puppeteer para renderizar HTML y convertir a PDF. Las plantillas de certificado seran documentos HTML con variables reemplazables ({{nombre}}, {{curso}}, etc.), permitiendo edición visual sin conocimiento de programación.

**Importación**: La importación soportara archivos Excel (.xlsx, .xls) y CSV con codificación UTF-8. El proceso realizara validación de RUT, detección de duplicados y campos obligatorios antes de confirmar la importación.

---

## 8. Plan de Implementación por Fases

### Fase 1: Estructura y Autenticación

Durante la primera fase se creara la estructura del proyecto con backend y frontend, se configurara la base de datos SQLite con Sequelize, se implementara el sistema de autenticación con JWT, se crearan los modelos de datos con migraciones, y se construira el layout base del frontend con navegación.

**Entregable verificable**: Login funcional, usuarios de prueba creados, navegación básica visible.

### Fase 2: CRUD de Entidades Principales

En la segunda fase se implementaran los endpoints REST para estudiantes, cursos y apoderados, se crearan las vistas de lista y formulario para cada entidad, se implementara la búsqueda y filtros correspondientes, y se agregara la paginación en tablas grandes.

**Entregable verificable**: Puedo crear, ver, editar y listar estudiantes y cursos; búsqueda funciona.

### Fase 3: Importación y Exportación

La tercera fase implementara el parseo de archivos Excel/CSV, el asistente de mapeo de columnas, la validación con reporte de errores, la exportación a Excel de cursos completos, y la exportación de fichas individuales.

**Entregable verificable**: Puedo importar 100 estudiantes desde Excel; puedo exportar un curso a planilla.

### Fase 4: Certificados PDF

En la cuarta fase se creara el sistema de plantillas de certificados, se implementara la generación de certificado de alumno regular, se agregara la generación en lote por curso, y se construira el repositorio de certificados generados.

**Entregable verificable**: Puedo generar un PDF de certificado para un estudiante; la plantilla es editable.

### Fase 5: Pulido y Preparación para Piloto

La fase final incluira la implementación completa de auditoría, los backups de base de datos, la documentación README detallada, los datos de ejemplo y plantilla de importación, y las pruebas de usuario y corrección de errores.

**Entregable verificable**: Sistema completo documentado, datos ejemplo funcionales, checklist de pruebas pasado.

---

## 9. Criterios de Éxito

El sistema se considerara completo cuando se cumplan los siguientes criterios funcionales verificables: es posible crear cursos y ver el listado de cursos con sus estudiantes; se pueden importar estudiantes desde una planilla Excel con validación; es posible editar la información de cualquier estudiante; existen vistas filtradas por curso y vista individual por estudiante; se puede exportar un curso completo a Excel o CSV; se puede generar un certificado de alumno regular en PDF desde una plantilla; existe login funcional con al menos dos roles diferentes; y el sistema registra quién hizo qué cambio y cuándo.

Adicionalmente, el código debe estar en un repositorio con estructura clara, la documentación debe permitir a un desarrollador levantar el proyecto desde cero, y deben existir datos de ejemplo para pruebas funcionales.

---

*Documento generado como parte del Checkpoint 1: Diseño del Sistema Administrativo Escolar.*
*Fecha de creación: 2026-03-04*
*Versión: 1.0*
