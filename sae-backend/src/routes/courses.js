/**
 * Rutas de cursos
 */

const express = require('express');
const router = express.Router();
const Joi = require('joi');
const { Op } = require('sequelize');
const { Course, Student, AuditLog } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const { crearLog } = require('../middleware/audit');

// Validación de curso
const courseSchema = Joi.object({
  nombre: Joi.string().required(),
  nivel: Joi.string().valid(
    'Prekinder', 'Kinder', 'Primero', 'Segundo', 'Tercero', 'Cuarto',
    'Quinto', 'Sexto', 'Séptimo', 'Octavo'
  ).required(),
  año: Joi.number().integer().min(2020).max(2100).required(),
  letra: Joi.string().max(5).allow('', null),
  profesorJefe: Joi.string().max(100).allow('', null),
  capacidad: Joi.number().integer().min(1).max(100).default(40),
  estado: Joi.string().valid('activo', 'inactivo', 'cerrado').default('activo')
});

/**
 * GET /api/courses
 * Listar cursos
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { año, estado, nivel } = req.query;

    const where = {};

    if (año) {
      where.año = parseInt(año);
    } else {
      where.año = new Date().getFullYear();
    }

    if (estado) {
      where.estado = estado;
    }

    if (nivel) {
      where.nivel = nivel;
    }

    const cursos = await Course.findAll({
      where,
      order: [
        ['nivel', 'ASC'],
        ['letra', 'ASC']
      ]
    });

    // Agregar conteo de estudiantes
    const cursosConConteo = [];
    for (const c of cursos) {
      const count = await Student.count({
        where: { cursoId: c.id, estado: 'activo' }
      });
      cursosConConteo.push({
        ...c.toJSON(),
        cantidadEstudiantes: count
      });
    }

    res.json({
      success: true,
      data: cursosConConteo
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/courses/:id
 * Obtener detalle de un curso
 */
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const curso = await Course.findByPk(req.params.id);

    if (!curso) {
      return res.status(404).json({
        success: false,
        mensaje: 'Curso no encontrado'
      });
    }

    const count = await Student.count({
      where: { cursoId: req.params.id, estado: 'activo' }
    });

    res.json({
      success: true,
      data: {
        ...curso.toJSON(),
        cantidadEstudiantes: count
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/courses/:id/estudiantes
 * Listar estudiantes de un curso
 */
router.get('/:id/estudiantes', authenticate, async (req, res, next) => {
  try {
    const curso = await Course.findByPk(req.params.id);

    if (!curso) {
      return res.status(404).json({
        success: false,
        mensaje: 'Curso no encontrado'
      });
    }

    const estudiantes = await Student.findAll({
      where: { cursoId: req.params.id },
      order: [
        ['apellidoPaterno', 'ASC'],
        ['apellidoMaterno', 'ASC'],
        ['nombres', 'ASC']
      ]
    });

    res.json({
      success: true,
      data: estudiantes
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/courses
 * Crear nuevo curso
 */
router.post('/', authenticate, authorize('admin', 'inspeccion'), async (req, res, next) => {
  try {
    const { error, value } = courseSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        mensaje: error.details[0].message
      });
    }

    const curso = await Course.create(value);

    await crearLog(
      req.usuario.id,
      'CREATE',
      'curso',
      curso.id,
      null,
      curso.toJSON(),
      req
    );

    res.status(201).json({
      success: true,
      mensaje: 'Curso creado correctamente',
      data: curso
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/courses/:id
 * Actualizar curso
 */
router.put('/:id', authenticate, authorize('admin', 'inspeccion'), async (req, res, next) => {
  try {
    const curso = await Course.findByPk(req.params.id);

    if (!curso) {
      return res.status(404).json({
        success: false,
        mensaje: 'Curso no encontrado'
      });
    }

    const datosAnteriores = curso.toJSON();

    const { error, value } = courseSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        mensaje: error.details[0].message
      });
    }

    await curso.update(value);

    await crearLog(
      req.usuario.id,
      'UPDATE',
      'curso',
      curso.id,
      datosAnteriores,
      curso.toJSON(),
      req
    );

    res.json({
      success: true,
      mensaje: 'Curso actualizado correctamente',
      data: curso
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/courses/:id
 * Eliminar curso
 */
router.delete('/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const curso = await Course.findByPk(req.params.id);

    if (!curso) {
      return res.status(404).json({
        success: false,
        mensaje: 'Curso no encontrado'
      });
    }

    const cantidadEstudiantes = await Student.count({
      where: { cursoId: req.params.id, estado: 'activo' }
    });

    if (cantidadEstudiantes > 0) {
      return res.status(400).json({
        success: false,
        mensaje: `No se puede eliminar el curso porque tiene ${cantidadEstudiantes} estudiantes activos`
      });
    }

    const datosAnteriores = curso.toJSON();

    await curso.update({ estado: 'inactivo' });

    await crearLog(
      req.usuario.id,
      'DELETE',
      'curso',
      curso.id,
      datosAnteriores,
      null,
      req
    );

    res.json({
      success: true,
      mensaje: 'Curso eliminado correctamente'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
