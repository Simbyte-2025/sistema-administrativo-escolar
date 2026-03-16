/**
 * Modelos de la base de datos
 */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

// Modelo de Usuario
const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  username: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  nombres: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  apellidos: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  rol: {
    type: DataTypes.ENUM('admin', 'inspeccion', 'secretaria', 'sololectura'),
    defaultValue: 'sololectura'
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  ultimoAcceso: {
    type: DataTypes.DATE,
    allowNull: true
  },
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'usuarios',
  timestamps: true
});

// Modelo de Curso
const Course = sequelize.define('Course', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  nombre: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  nivel: {
    type: DataTypes.ENUM(
      'Prekinder', 'Kinder', 'Primero', 'Segundo', 'Tercero', 'Cuarto',
      'Quinto', 'Sexto', 'Séptimo', 'Octavo'
    ),
    allowNull: false
  },
  año: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: new Date().getFullYear()
  },
  letra: {
    type: DataTypes.STRING(5),
    allowNull: true
  },
  profesorJefe: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  capacidad: {
    type: DataTypes.INTEGER,
    defaultValue: 40
  },
  estado: {
    type: DataTypes.ENUM('activo', 'inactivo', 'cerrado'),
    defaultValue: 'activo'
  }
}, {
  tableName: 'cursos',
  timestamps: true
});

// Modelo de Estudiante
const Student = sequelize.define('Student', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  run: {
    type: DataTypes.STRING(12),
    allowNull: false,
    unique: true
  },
  dv: {
    type: DataTypes.STRING(1),
    allowNull: false
  },
  codigoAlumno: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  nombres: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  apellidoPaterno: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  apellidoMaterno: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  fechaNacimiento: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  genero: {
    type: DataTypes.ENUM('Masculino', 'Femenino', 'Otro'),
    allowNull: true
  },
  domicilio: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  comuna: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  region: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  telefono: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  estado: {
    type: DataTypes.ENUM('activo', 'retirado', 'egresado'),
    defaultValue: 'activo'
  },
  observaciones: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  antecedentesSalud: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  datosPlanilla: {
    type: DataTypes.JSON,
    allowNull: true
  },
  fechaMatricula: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  fechaRetiro: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  cursoId: {
    type: DataTypes.UUID,
    allowNull: false
  }
}, {
  tableName: 'estudiantes',
  timestamps: true
});

// Modelo de Apoderado
const Guardian = sequelize.define('Guardian', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  run: {
    type: DataTypes.STRING(12),
    allowNull: true,
    unique: true
  },
  dv: {
    type: DataTypes.STRING(1),
    allowNull: true
  },
  nombres: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  apellidoPaterno: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  apellidoMaterno: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  parentesco: {
    type: DataTypes.ENUM('padre', 'madre', 'tutorLegal', 'otro'),
    allowNull: true
  },
  telefono: {
    type: DataTypes.STRING(20),
    allowNull: false
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  direccion: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  ocupacion: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  origenImportacion: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  datosIncompletos: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  tableName: 'apoderados',
  timestamps: true
});

// Modelo de Contacto de Emergencia
const EmergencyContact = sequelize.define('EmergencyContact', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  nombres: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  apellidoPaterno: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  telefono: {
    type: DataTypes.STRING(20),
    allowNull: false
  },
  parentesco: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  prioridad: {
    type: DataTypes.INTEGER,
    defaultValue: 1
  },
  estudianteId: {
    type: DataTypes.UUID,
    allowNull: false
  }
}, {
  tableName: 'contactos_emergencia',
  timestamps: true
});

// Tabla pivote Estudiante-Apoderado
const StudentGuardian = sequelize.define('StudentGuardian', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  estudianteId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  apoderoId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  esPrincipal: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  tableName: 'estudiante_apoderado',
  timestamps: true
});

// Modelo de Auditoría
const AuditLog = sequelize.define('AuditLog', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  usuarioId: {
    type: DataTypes.UUID,
    allowNull: true
  },
  accion: {
    type: DataTypes.ENUM('CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'EXPORT', 'IMPORT'),
    allowNull: false
  },
  entidad: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  entidadId: {
    type: DataTypes.UUID,
    allowNull: true
  },
  datosAnteriores: {
    type: DataTypes.JSON,
    allowNull: true
  },
  datosNuevos: {
    type: DataTypes.JSON,
    allowNull: true
  },
  ip: {
    type: DataTypes.STRING(45),
    allowNull: true
  },
  userAgent: {
    type: DataTypes.STRING(255),
    allowNull: true
  }
}, {
  tableName: 'auditoria',
  timestamps: true
});

// Modelo de Plantilla de Certificado
const CertificateTemplate = sequelize.define('CertificateTemplate', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  nombre: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  tipo: {
    type: DataTypes.ENUM('alumnoRegular', 'concentracionNotas', 'conducta', 'otros'),
    defaultValue: 'otros'
  },
  contenidoHtml: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  variables: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  version: {
    type: DataTypes.INTEGER,
    defaultValue: 1
  },
  activa: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'plantillas_certificados',
  timestamps: true
});

// Modelo de Certificado Generado
const GeneratedCertificate = sequelize.define('GeneratedCertificate', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  estudianteId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  plantillaId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  datos: {
    type: DataTypes.JSON,
    allowNull: false
  },
  archivoPdf: {
    type: DataTypes.STRING(255),
    allowNull: true
  }
}, {
  tableName: 'certificados_generados',
  timestamps: true
});

// Relaciones
Student.belongsTo(Course, { foreignKey: 'cursoId', as: 'curso' });
Course.hasMany(Student, { foreignKey: 'cursoId', as: 'estudiantes' });

Student.belongsToMany(Guardian, { through: StudentGuardian, foreignKey: 'estudianteId', as: 'apoderados' });
Guardian.belongsToMany(Student, { through: StudentGuardian, foreignKey: 'apoderoId', as: 'estudiantes' });

Student.hasMany(EmergencyContact, { foreignKey: 'estudianteId', as: 'contactosEmergencia' });
EmergencyContact.belongsTo(Student, { foreignKey: 'estudianteId', as: 'estudiante' });

User.hasMany(AuditLog, { foreignKey: 'usuarioId', as: 'logs' });
AuditLog.belongsTo(User, { foreignKey: 'usuarioId', as: 'usuario' });

Student.hasMany(GeneratedCertificate, { foreignKey: 'estudianteId', as: 'certificados' });
GeneratedCertificate.belongsTo(Student, { foreignKey: 'estudianteId', as: 'estudiante' });

CertificateTemplate.hasMany(GeneratedCertificate, { foreignKey: 'plantillaId', as: 'certificados' });
GeneratedCertificate.belongsTo(CertificateTemplate, { foreignKey: 'plantillaId', as: 'plantilla' });

module.exports = {
  User,
  Course,
  Student,
  Guardian,
  EmergencyContact,
  StudentGuardian,
  AuditLog,
  CertificateTemplate,
  GeneratedCertificate
};
