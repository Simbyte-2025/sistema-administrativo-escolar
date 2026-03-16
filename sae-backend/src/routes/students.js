/**
 * Rutas de estudiantes
 */

const express = require('express');
const router = express.Router();
const Joi = require('joi');
const { Op } = require('sequelize');
const { Student, Course, Guardian, EmergencyContact, StudentGuardian, AuditLog } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const { crearLog } = require('../middleware/audit');
const { validarRUT, formatearRUT } = require('../utils/rut');

// Validación de estudiante
const studentSchema = Joi.object({
  run: Joi.string().required(),
  codigoAlumno: Joi.string().allow('', null),
  nombres: Joi.string().required(),
  apellidoPaterno: Joi.string().required(),
  apellidoMaterno: Joi.string().allow('', null),
  fechaNacimiento: Joi.date().required(),
  genero: Joi.string().valid('Masculino', 'Femenino', 'Otro').allow(null),
  domicilio: Joi.string().allow('', null),
  comuna: Joi.string().allow('', null),
  region: Joi.string().allow('', null),
  telefono: Joi.string().allow('', null),
  email: Joi.string().email().allow('', null),
  cursoId: Joi.string().uuid().required(),
  estado: Joi.string().valid('activo', 'retirado', 'egresado').default('activo'),
  observaciones: Joi.string().allow('', null),
  antecedentesSalud: Joi.string().allow('', null),
  datosPlanilla: Joi.object().allow(null),
  fechaMatricula: Joi.date().allow(null),
  fechaRetiro: Joi.date().allow(null)
});

/**
 * GET /api/students
 * Listar estudiantes con paginación y filtros
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      curso,
      estado,
      search,
      sortBy = 'apellidoPaterno',
      sortOrder = 'ASC'
    } = req.query;

    const where = {};

    if (curso) {
      where.cursoId = curso;
    }

    if (estado) {
      where.estado = estado;
    }

    if (search) {
      where[Op.or] = [
        { nombres: { [Op.like]: `%${search}%` } },
        { apellidoPaterno: { [Op.like]: `%${search}%` } },
        { apellidoMaterno: { [Op.like]: `%${search}%` } },
        { run: { [Op.like]: `%${search.replace(/\./g, '')}%` } }
      ];
    }

    const offset = (page - 1) * limit;

    const { count, rows: estudiantes } = await Student.findAndCountAll({
      where,
      include: [
        { model: Course, as: 'curso', attributes: ['id', 'nombre', 'nivel', 'año'] }
      ],
      order: [[sortBy, sortOrder]],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    const estudiantesFormateados = estudiantes.map(e => ({
      ...e.toJSON(),
      run: formatearRUT(`${e.run}${e.dv}`)
    }));

    res.json({
      success: true,
      data: estudiantesFormateados,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/students/:id
 * Obtener detalle de un estudiante
 */
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const estudiante = await Student.findByPk(req.params.id, {
      include: [
        { model: Course, as: 'curso', attributes: ['id', 'nombre', 'nivel', 'año'] },
        {
          model: Guardian,
          as: 'apoderados',
          through: { attributes: ['esPrincipal'] }
        },
        { model: EmergencyContact, as: 'contactosEmergencia' }
      ]
    });

    if (!estudiante) {
      return res.status(404).json({
        success: false,
        mensaje: 'Estudiante no encontrado'
      });
    }

    res.json({
      success: true,
      data: {
        ...estudiante.toJSON(),
        run: formatearRUT(`${estudiante.run}${estudiante.dv}`)
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/students
 * Crear nuevo estudiante
 */
router.post('/', authenticate, authorize('admin', 'inspeccion', 'secretaria'), async (req, res, next) => {
  try {
    const { error, value } = studentSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        mensaje: error.details[0].message
      });
    }

    // Validar RUT
    const validacionRUT = validarRUT(value.run);
    if (!validacionRUT.valido) {
      return res.status(400).json({
        success: false,
        mensaje: validacionRUT.mensaje
      });
    }

    // Verificar duplicado
    const existente = await Student.findOne({
      where: { run: validacionRUT.rut }
    });

    if (existente) {
      return res.status(400).json({
        success: false,
        mensaje: 'Ya existe un estudiante con este RUN'
      });
    }

    const estudiante = await Student.create({
      ...value,
      run: validacionRUT.rut,
      dv: validacionRUT.dv
    });

    await crearLog(
      req.usuario.id,
      'CREATE',
      'estudiante',
      estudiante.id,
      null,
      estudiante.toJSON(),
      req
    );

    const estudianteCompleto = await Student.findByPk(estudiante.id, {
      include: [
        { model: Course, as: 'curso', attributes: ['id', 'nombre', 'nivel', 'año'] }
      ]
    });

    res.status(201).json({
      success: true,
      mensaje: 'Estudiante creado correctamente',
      data: {
        ...estudianteCompleto.toJSON(),
        run: formatearRUT(`${estudianteCompleto.run}${estudianteCompleto.dv}`)
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/students/:id
 * Actualizar estudiante
 */
router.put('/:id', authenticate, authorize('admin', 'inspeccion', 'secretaria'), async (req, res, next) => {
  try {
    const estudiante = await Student.findByPk(req.params.id);

    if (!estudiante) {
      return res.status(404).json({
        success: false,
        mensaje: 'Estudiante no encontrado'
      });
    }

    const datosAnteriores = estudiante.toJSON();

    const { error, value } = studentSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        mensaje: error.details[0].message
      });
    }

    // Validar RUT si cambió
    if (value.run && value.run !== estudiante.run) {
      const validacionRUT = validarRUT(value.run);
      if (!validacionRUT.valido) {
        return res.status(400).json({
          success: false,
          mensaje: validacionRUT.mensaje
        });
      }

      const existente = await Student.findOne({
        where: { run: validacionRUT.rut, id: { [Op.ne]: req.params.id } }
      });

      if (existente) {
        return res.status(400).json({
          success: false,
          mensaje: 'Ya existe otro estudiante con este RUN'
        });
      }

      value.run = validacionRUT.rut;
      value.dv = validacionRUT.dv;
    }

    await estudiante.update(value);

    await crearLog(
      req.usuario.id,
      'UPDATE',
      'estudiante',
      estudiante.id,
      datosAnteriores,
      estudiante.toJSON(),
      req
    );

    const estudianteActualizado = await Student.findByPk(estudiante.id, {
      include: [
        { model: Course, as: 'curso', attributes: ['id', 'nombre', 'nivel', 'año'] }
      ]
    });

    res.json({
      success: true,
      mensaje: 'Estudiante actualizado correctamente',
      data: {
        ...estudianteActualizado.toJSON(),
        run: formatearRUT(`${estudianteActualizado.run}${estudianteActualizado.dv}`)
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/students/:id
 * Eliminar estudiante (soft delete)
 */
router.delete('/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const estudiante = await Student.findByPk(req.params.id);

    if (!estudiante) {
      return res.status(404).json({
        success: false,
        mensaje: 'Estudiante no encontrado'
      });
    }

    const datosAnteriores = estudiante.toJSON();

    await estudiante.update({ estado: 'retirado', fechaRetiro: new Date() });

    await crearLog(
      req.usuario.id,
      'DELETE',
      'estudiante',
      estudiante.id,
      datosAnteriores,
      null,
      req
    );

    res.json({
      success: true,
      mensaje: 'Estudiante marcado como retiro correctamente'
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/students/:id/historial
 * Historial de cambios de un estudiante
 */
router.get('/:id/historial', authenticate, async (req, res, next) => {
  try {
    const estudiante = await Student.findByPk(req.params.id);

    if (!estudiante) {
      return res.status(404).json({
        success: false,
        mensaje: 'Estudiante no encontrado'
      });
    }

    const historial = await AuditLog.findAll({
      where: {
        entidad: 'estudiante',
        entidadId: req.params.id
      },
      include: [
        { model: require('../models').User, as: 'usuario', attributes: ['nombres', 'apellidos', 'username'] }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: historial
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
