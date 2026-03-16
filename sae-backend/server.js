/**
 * Sistema Administrativo Escolar - Backend
 * Punto de entrada del servidor Express
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const { sequelize } = require('./src/config/database');
const { User, Course, Student } = require('./src/models');
const authRoutes = require('./src/routes/auth');
const studentRoutes = require('./src/routes/students');
const courseRoutes = require('./src/routes/courses');
const guardianRoutes = require('./src/routes/guardians');
const importRoutes = require('./src/routes/import');
const exportRoutes = require('./src/routes/export');
const certificateRoutes = require('./src/routes/certificates');
const auditRoutes = require('./src/routes/audit');
const utilityRoutes = require('./src/routes/utilities');
const errorHandler = require('./src/middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3001;
const LEGACY_DEMO_LEVELS = ['PrimeroMedio', 'SegundoMedio', 'TerceroMedio', 'CuartoMedio'];

const allowedOrigins = (process.env.FRONTEND_URLS || process.env.FRONTEND_URL || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error(`Origen no permitido por CORS: ${origin}`));
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Rutas de la API
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/guardians', guardianRoutes);
app.use('/api/import', importRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/utilities', utilityRoutes);

// Ruta de prueba
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Manejo de errores
app.use(errorHandler);

async function ensureColumn(tableName, columnName, sqlDefinition) {
  const [rows] = await sequelize.query(`PRAGMA table_info(${tableName});`);
  const exists = rows.some((row) => row.name === columnName);
  if (!exists) {
    await sequelize.query(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${sqlDefinition};`);
    console.log(`Columna agregada: ${tableName}.${columnName}`);
  }
}

async function ensureSchema() {
  await ensureColumn('estudiantes', 'codigo_alumno', 'VARCHAR(50)');
  await ensureColumn('estudiantes', 'antecedentes_salud', 'TEXT');
  await ensureColumn('estudiantes', 'datos_planilla', 'JSON');
  await ensureColumn('apoderados', 'origen_importacion', 'VARCHAR(50)');
  await ensureColumn('apoderados', 'datos_incompletos', 'TINYINT(1) DEFAULT 0');
}

async function bootstrapInitialData() {
  const userCount = await User.count();
  if (userCount === 0) {
    await User.bulkCreate([
      {
        username: 'admin',
        password: await bcrypt.hash('admin123', 10),
        nombres: 'Administrador',
        apellidos: 'Sistema',
        rol: 'admin',
        email: 'admin@escuela.cl',
        activo: true
      },
      {
        username: 'inspector',
        password: await bcrypt.hash('inspector123', 10),
        nombres: 'Juan',
        apellidos: 'Inspector',
        rol: 'inspeccion',
        email: 'inspector@escuela.cl',
        activo: true
      },
      {
        username: 'secretaria',
        password: await bcrypt.hash('secreta123', 10),
        nombres: 'Maria',
        apellidos: 'Secretaria',
        rol: 'secretaria',
        email: 'secretaria@escuela.cl',
        activo: true
      },
      {
        username: 'lector',
        password: await bcrypt.hash('lector123', 10),
        nombres: 'Pedro',
        apellidos: 'Lector',
        rol: 'sololectura',
        email: 'lector@escuela.cl',
        activo: true
      }
    ]);

    console.log('Usuarios iniciales creados');
  }

  const courseCount = await Course.count();
  if (courseCount === 0) {
    const year = new Date().getFullYear();
    await Course.bulkCreate([
      { nombre: 'Prekinder A', nivel: 'Prekinder', año: year, letra: 'A', profesorJefe: '', capacidad: 30, estado: 'activo' },
      { nombre: 'Kinder A', nivel: 'Kinder', año: year, letra: 'A', profesorJefe: '', capacidad: 30, estado: 'activo' },
      { nombre: 'Primero Basico A', nivel: 'Primero', año: year, letra: 'A', profesorJefe: '', capacidad: 40, estado: 'activo' },
      { nombre: 'Segundo Basico A', nivel: 'Segundo', año: year, letra: 'A', profesorJefe: '', capacidad: 40, estado: 'activo' },
      { nombre: 'Tercero Basico A', nivel: 'Tercero', año: year, letra: 'A', profesorJefe: '', capacidad: 40, estado: 'activo' },
      { nombre: 'Cuarto Basico A', nivel: 'Cuarto', año: year, letra: 'A', profesorJefe: '', capacidad: 40, estado: 'activo' },
      { nombre: 'Quinto Basico A', nivel: 'Quinto', año: year, letra: 'A', profesorJefe: '', capacidad: 40, estado: 'activo' },
      { nombre: 'Sexto Basico A', nivel: 'Sexto', año: year, letra: 'A', profesorJefe: '', capacidad: 40, estado: 'activo' },
      { nombre: 'Septimo Basico A', nivel: 'Séptimo', año: year, letra: 'A', profesorJefe: '', capacidad: 40, estado: 'activo' },
      { nombre: 'Octavo Basico A', nivel: 'Octavo', año: year, letra: 'A', profesorJefe: '', capacidad: 40, estado: 'activo' },
    ]);

    console.log('Cursos iniciales creados');
  }
}

async function cleanupUnsupportedCourses() {
  const legacyCourses = await Course.findAll({
    where: { nivel: LEGACY_DEMO_LEVELS }
  });

  for (const course of legacyCourses) {
    const studentCount = await Student.count({
      where: {
        cursoId: course.id,
        estado: 'activo'
      }
    });

    if (studentCount === 0) {
      await course.destroy();
      console.log(`Curso demo eliminado: ${course.nombre}`);
      continue;
    }

    await course.update({ estado: 'inactivo' });
    console.log(`Curso demo desactivado por tener estudiantes asociados: ${course.nombre}`);
  }
}

// Iniciar servidor
async function startServer() {
  try {
    // Sincronizar base de datos
    await sequelize.authenticate();
    console.log('✓ Conexión a la base de datos establecida');

    await sequelize.sync();
    console.log('✓ Modelos sincronizados con la base de datos');

    await ensureSchema();
    await bootstrapInitialData();
    await cleanupUnsupportedCourses();

    app.listen(PORT, () => {
      console.log(`✓ Servidor corriendo en http://localhost:${PORT}`);
      console.log(`✓ Entorno: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('✗ Error al iniciar el servidor:', error);
    process.exit(1);
  }
}

startServer();
