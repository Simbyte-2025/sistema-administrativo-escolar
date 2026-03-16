/**
 * Semillas de la base de datos
 * Datos iniciales para el sistema
 */

const bcrypt = require('bcryptjs');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Crear usuarios
    const passwordHash = await bcrypt.hash('admin123', 10);

    await queryInterface.bulkInsert('usuarios', [
      {
        id: '00000000-0000-0000-0000-000000000001',
        username: 'admin',
        password: passwordHash,
        nombres: 'Administrador',
        apellidos: 'Sistema',
        rol: 'admin',
        email: 'admin@escuela.cl',
        activo: 1,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '00000000-0000-0000-0000-000000000002',
        username: 'director',
        password: passwordHash,
        nombres: 'María José',
        apellidos: 'González',
        rol: 'inspeccion',
        email: 'director@escuela.cl',
        activo: 1,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '00000000-0000-0000-0000-000000000003',
        username: 'secretaria',
        password: passwordHash,
        nombres: 'Carmen Luz',
        apellidos: 'Rojas',
        rol: 'secretaria',
        email: 'secretaria@escuela.cl',
        activo: 1,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '00000000-0000-0000-0000-000000000004',
        username: 'lectura',
        password: passwordHash,
        nombres: 'Usuario',
        apellidos: 'Solo Lectura',
        rol: 'sololectura',
        email: 'lectura@escuela.cl',
        activo: 1,
        created_at: new Date(),
        updated_at: new Date()
      }
    ]);

    // Crear cursos
    const añoActual = new Date().getFullYear();

    await queryInterface.bulkInsert('cursos', [
      { id: '10000000-0000-0000-0000-000000000001', nombre: 'Prekinder A', nivel: 'Prekinder', año: añoActual, letra: 'A', profesorJefe: 'Ana López', capacidad: 25, estado: 'activo', created_at: new Date(), updated_at: new Date() },
      { id: '10000000-0000-0000-0000-000000000002', nombre: 'Kinder A', nivel: 'Kinder', año: añoActual, letra: 'A', profesorJefe: 'Ana López', capacidad: 25, estado: 'activo', created_at: new Date(), updated_at: new Date() },
      { id: '10000000-0000-0000-0000-000000000003', nombre: 'Primero Básico A', nivel: 'Primero', año: añoActual, letra: 'A', profesorJefe: 'Roberto Sánchez', capacidad: 35, estado: 'activo', created_at: new Date(), updated_at: new Date() },
      { id: '10000000-0000-0000-0000-000000000004', nombre: 'Segundo Básico A', nivel: 'Segundo', año: añoActual, letra: 'A', profesorJefe: 'Roberto Sánchez', capacidad: 35, estado: 'activo', created_at: new Date(), updated_at: new Date() },
      { id: '10000000-0000-0000-0000-000000000005', nombre: 'Tercero Básico A', nivel: 'Tercero', año: añoActual, letra: 'A', profesorJefe: 'Patricia Mendoza', capacidad: 35, estado: 'activo', created_at: new Date(), updated_at: new Date() },
      { id: '10000000-0000-0000-0000-000000000006', nombre: 'Cuarto Básico A', nivel: 'Cuarto', año: añoActual, letra: 'A', profesorJefe: 'Patricia Mendoza', capacidad: 35, estado: 'activo', created_at: new Date(), updated_at: new Date() },
      { id: '10000000-0000-0000-0000-000000000007', nombre: 'Quinto Básico A', nivel: 'Quinto', año: añoActual, letra: 'A', profesorJefe: 'Jorge Valenzuela', capacidad: 35, estado: 'activo', created_at: new Date(), updated_at: new Date() },
      { id: '10000000-0000-0000-0000-000000000008', nombre: 'Sexto Básico A', nivel: 'Sexto', año: añoActual, letra: 'A', profesorJefe: 'Jorge Valenzuela', capacidad: 35, estado: 'activo', created_at: new Date(), updated_at: new Date() },
      { id: '10000000-0000-0000-0000-000000000009', nombre: 'Séptimo Básico A', nivel: 'Séptimo', año: añoActual, letra: 'A', profesorJefe: 'Lorena Fuentes', capacidad: 35, estado: 'activo', created_at: new Date(), updated_at: new Date() },
      { id: '10000000-0000-0000-0000-000000000010', nombre: 'Primero Medio A', nivel: 'PrimeroMedio', año: añoActual, letra: 'A', profesorJefe: 'Lorena Fuentes', capacidad: 35, estado: 'activo', created_at: new Date(), updated_at: new Date() },
      { id: '10000000-0000-0000-0000-000000000011', nombre: 'Segundo Medio A', nivel: 'SegundoMedio', año: añoActual, letra: 'A', profesorJefe: 'Carlos Ibarra', capacidad: 35, estado: 'activo', created_at: new Date(), updated_at: new Date() },
      { id: '10000000-0000-0000-0000-000000000012', nombre: 'Tercero Medio A', nivel: 'TerceroMedio', año: añoActual, letra: 'A', profesorJefe: 'Carlos Ibarra', capacidad: 35, estado: 'activo', created_at: new Date(), updated_at: new Date() },
      { id: '10000000-0000-0000-0000-000000000013', nombre: 'Cuarto Medio A', nivel: 'CuartoMedio', año: añoActual, letra: 'A', profesorJefe: 'Diana Torres', capacidad: 35, estado: 'activo', created_at: new Date(), updated_at: new Date() }
    ]);

    // Crear estudiantes de ejemplo
    const estudiantes = [
      { run: '12345678', dv: '5', nombres: 'Juan Pedro', apellidoPaterno: 'García', apellidoMaterno: 'López', fechaNacimiento: '2015-03-15', genero: 'Masculino', domicilio: 'Av. Principal 123', comuna: 'Santiago', region: 'Metropolitana', telefono: '+56912345678', email: 'juan.garcia@email.com', cursoId: '10000000-0000-0000-0000-000000000003', estado: 'activo', observaciones: 'Alergia a frutos secos', fechaMatricula: `${añoActual}-03-01` },
      { run: '23456789', dv: '0', nombres: 'María José', apellidoPaterno: 'Rodríguez', apellidoMaterno: 'Fernández', fechaNacimiento: '2015-08-22', genero: 'Femenino', domicilio: 'Calle Norte 456', comuna: 'Las Condes', region: 'Metropolitana', telefono: '+56923456789', email: 'maria.rodriguez@email.com', cursoId: '10000000-0000-0000-0000-000000000003', estado: 'activo', observaciones: '', fechaMatricula: `${añoActual}-03-01` },
      { run: '34567890', dv: '1', nombres: 'Pedro Antonio', apellidoPaterno: 'Martínez', apellidoMaterno: 'Sánchez', fechaNacimiento: '2014-11-10', genero: 'Masculino', domicilio: 'Pasaje Sur 789', comuna: 'Providencia', region: 'Metropolitana', telefono: '+56934567890', email: 'pedro.martinez@email.com', cursoId: '10000000-0000-0000-0000-000000000004', estado: 'activo', observaciones: 'Premio excelencia académica', fechaMatricula: `${añoActual}-03-02` },
      { run: '45678901', dv: '2', nombres: 'Ana Sofía', apellidoPaterno: 'Hernández', apellidoMaterno: 'Gómez', fechaNacimiento: '2014-05-28', genero: 'Femenino', domicilio: 'Av. Oriente 321', comuna: 'Ñuñoa', region: 'Metropolitana', telefono: '+56945678901', email: 'ana.hernandez@email.com', cursoId: '10000000-0000-0000-0000-000000000004', estado: 'activo', observaciones: '', fechaMatricula: `${añoActual}-03-02` },
      { run: '56789012', dv: '3', nombres: 'Diego Andrés', apellidoPaterno: 'Vargas', apellidoMaterno: 'Lira', fechaNacimiento: '2013-02-14', genero: 'Masculino', domicilio: 'Calle Central 654', comuna: 'Maipú', region: 'Metropolitana', telefono: '+56956789012', email: 'diego.vargas@email.com', cursoId: '10000000-0000-0000-0000-000000000005', estado: 'activo', observaciones: 'Integrante equipo de fútbol', fechaMatricula: `${añoActual}-03-03` },
      { run: '67890123', dv: '4', nombres: 'Isidora Paz', apellidoPaterno: 'Méndez', apellidoMaterno: 'Cisternas', fechaNacimiento: '2013-09-05', genero: 'Femenino', domicilio: 'Av. Libertad 987', comuna: 'La Florida', region: 'Metropolitana', telefono: '+56967890123', email: 'isidora.mendez@email.com', cursoId: '10000000-0000-0000-0000-000000000005', estado: 'activo', observaciones: '', fechaMatricula: `${añoActual}-03-03` },
      { run: '78901234', dv: '5', nombres: 'Gabriel Eduardo', apellidoPaterno: 'Castro', apellidoMaterno: 'Orellana', fechaNacimiento: '2012-12-20', genero: 'Masculino', domicilio: 'Calle Primavera 147', comuna: 'San Bernardo', region: 'Metropolitana', telefono: '+56978901234', email: 'gabriel.castro@email.com', cursoId: '10000000-0000-0000-0000-000000000006', estado: 'activo', observaciones: 'Representante de curso', fechaMatricula: `${añoActual}-03-04` },
      { run: '89012345', dv: '6', nombres: 'Valentina Cristina', apellidoPaterno: 'Flores', apellidoMaterno: 'Vergara', fechaNacimiento: '2012-07-08', genero: 'Femenino', domicilio: 'Av. Invernal 258', comuna: 'Pudahuel', region: 'Metropolitana', telefono: '+56989012345', email: 'valentina.flores@email.com', cursoId: '10000000-0000-0000-0000-000000000006', estado: 'activo', observaciones: '', fechaMatricula: `${añoActual}-03-04` },
      { run: '90123456', dv: '7', nombres: 'Matías Alejandro', apellidoPaterno: 'Navarro', apellidoMaterno: 'Leiva', fechaNacimiento: '2011-04-30', genero: 'Masculino', domicilio: 'Calle Verano 369', comuna: 'Quilicura', region: 'Metropolitana', telefono: '+56990123456', email: 'matias.navarro@email.com', cursoId: '10000000-0000-0000-0000-000000000007', estado: 'activo', observaciones: '', fechaMatricula: `${añoActual}-03-05` },
      { run: '01234567', dv: '8', nombres: 'Emilia Josefina', apellidoPaterno: 'Aguilar', apellidoMaterno: 'Soto', fechaNacimiento: '2011-10-12', genero: 'Femenino', domicilio: 'Av. Otoño 741', comuna: 'Renca', region: 'Metropolitana', telefono: '+56901234567', email: 'emilia.aguilar@email.com', cursoId: '10000000-0000-0000-0000-000000000007', estado: 'activo', observaciones: 'Participa en coro escolar', fechaMatricula: `${añoActual}-03-05` }
    ];

    for (const est of estudiantes) {
      est.id = require('uuid').v4();
      est.created_at = new Date();
      est.updated_at = new Date();
    }

    await queryInterface.bulkInsert('estudiantes', estudiantes);

    // Crear apoderados de ejemplo
    await queryInterface.bulkInsert('apoderados', [
      { id: '20000000-0000-0000-0000-000000000001', run: '11111111', dv: '1', nombres: 'Carlos Enrique', apellidoPaterno: 'García', apellidoMaterno: 'Mora', parentesco: 'padre', telefono: '+56911111111', email: 'carlos.garcia@email.com', direccion: 'Av. Principal 123', ocupacion: 'Ingeniero', created_at: new Date(), updated_at: new Date() },
      { id: '20000000-0000-0000-0000-000000000002', run: '22222222', dv: '2', nombres: 'Laura Cristina', apellidoPaterno: 'López', apellidoMaterno: 'Pérez', parentesco: 'madre', telefono: '+56922222222', email: 'laura.lopez@email.com', direccion: 'Av. Principal 123', ocupacion: 'Abogada', created_at: new Date(), updated_at: new Date() },
      { id: '20000000-0000-0000-0000-000000000003', run: '33333333', dv: '3', nombres: 'Roberto Antonio', apellidoPaterno: 'Rodríguez', apellidoMaterno: 'Sánchez', parentesco: 'padre', telefono: '+56933333333', email: 'roberto.rodriguez@email.com', direccion: 'Calle Norte 456', ocupacion: 'Médico', created_at: new Date(), updated_at: new Date() }
    ]);

    // Vincular apoderados a estudiantes
    await queryInterface.bulkInsert('estudiante_apoderado', [
      { id: '30000000-0000-0000-0000-000000000001', estudianteId: estudiantes[0].id, apoderoId: '20000000-0000-0000-0000-000000000001', esPrincipal: 1, created_at: new Date(), updated_at: new Date() },
      { id: '30000000-0000-0000-0000-000000000002', estudianteId: estudiantes[0].id, apoderoId: '20000000-0000-0000-0000-000000000002', esPrincipal: 0, created_at: new Date(), updated_at: new Date() },
      { id: '30000000-0000-0000-0000-000000000003', estudianteId: estudiantes[1].id, apoderoId: '20000000-0000-0000-0000-000000000003', esPrincipal: 1, created_at: new Date(), updated_at: new Date() }
    ]);

    // Crear plantilla de certificado de alumno regular
    const plantillaCertificado = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Certificado de Alumno Regular</title>
  <style>
    body { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.5; margin: 2cm; }
    .header { text-align: center; margin-bottom: 30px; }
    .header h1 { font-size: 18pt; font-weight: bold; margin-bottom: 10px; }
    .header h2 { font-size: 14pt; font-weight: normal; margin-bottom: 20px; }
    .content { text-align: justify; margin: 30px 0; }
    .destinatario { font-weight: bold; text-align: center; margin: 20px 0; }
    .nombre-alumno { text-align: center; font-size: 14pt; margin: 20px 0; }
    .firma { margin-top: 50px; text-align: center; }
    .firma-line { border-top: 1px solid #000; width: 250px; margin: 10px auto; }
    .pie { font-size: 10pt; text-align: center; margin-top: 30px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>{{escuela_nombre}}</h1>
    <h2>RBD: {{rbd}} - {{dependencia}}</h2>
    <h2>Certificado de Alumno Regular</h2>
  </div>
  <div class="destinatario"><p>SECRETARÍA DE ESTUDIOS</p></div>
  <div class="content">
    <p>Quién suscribe, <strong>{{director_nombre}}</strong>, Director(a) del establecimiento educacional <strong>{{escuela_nombre}}</strong>, CERTIFICA que el(la) alumno(a):</p>
    <div class="nombre-alumno"><strong>{{nombre}}</strong></div>
    <p>RUN: <strong>{{run}}</strong>, es alumno(a) regular del curso <strong>{{curso}}</strong>, nivel <strong>{{nivel}}</strong>, año académico <strong>{{año}}</strong>.</p>
    <p>El(la) estudiante se encuentra actualmente <strong>activo(a)</strong> en nuestros registros académicos.</p>
    <p>Se extiende el presente certificado a petición del interesado(a) para los fines que estime convenientes.</p>
  </div>
  <div class="firma">
    <p>{{ciudad}}, {{diaActual}} de {{mesActual}} de {{añoActual}}</p>
    <br><br>
    <div class="firma-line"></div>
    <p><strong>{{director_nombre}}</strong></p>
    <p>Director(a) del Establecimiento</p>
  </div>
  <div class="pie">
    <p>{{escuela_direccion}} - Fono: {{escuela_fono}} - Email: {{escuela_email}}</p>
  </div>
</body>
</html>`;

    await queryInterface.bulkInsert('plantillas_certificados', [
      {
        id: '40000000-0000-0000-0000-000000000001',
        nombre: 'Certificado de Alumno Regular',
        tipo: 'alumnoRegular',
        contenidoHtml: plantillaCertificado,
        variables: JSON.stringify(['escuela_nombre', 'rbd', 'dependencia', 'director_nombre', 'escuela_direccion', 'escuela_fono', 'escuela_email', 'ciudad']),
        version: 1,
        activa: 1,
        created_at: new Date(),
        updated_at: new Date()
      }
    ]);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('estudiante_apoderado', null, {});
    await queryInterface.bulkDelete('apoderados', null, {});
    await queryInterface.bulkDelete('estudiantes', null, {});
    await queryInterface.bulkDelete('cursos', null, {});
    await queryInterface.bulkDelete('plantillas_certificados', null, {});
    await queryInterface.bulkDelete('usuarios', null, {});
  }
};
