/**
 * Rutas de apoderados
 */

const express = require('express');
const router = express.Router();
const Joi = require('joi');
const { Op } = require('sequelize');
const { Guardian, Student, StudentGuardian } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const { crearLog } = require('../middleware/audit');
const { validarRUT, formatearRUT } = require('../utils/rut');

// Validación de apoderado
const guardianSchema = Joi.object({
  run: Joi.string().required(),
  nombres: Joi.string().required(),
  apellidoPaterno: Joi.string().required(),
  apellidoMaterno: Joi.string().allow('', null),
  parentesco: Joi.string().valid('padre', 'madre', 'tutorLegal', 'otro').allow(null),
  telefono: Joi.string().required(),
  email: Joi.string().email().allow('', null),
  direccion: Joi.string().allow('', null),
  ocupacion: Joi.string().allow('', null)
});

/**
 * GET /api/guardians
 * Listar apoderados
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;

    const where = {};

    if (search) {
      where[Op.or] = [
        { nombres: { [Op.like]: `%${search}%` } },
        { apellidoPaterno: { [Op.like]: `%${search}%` } },
        { apellidoMaterno: { [Op.like]: `%${search}%` } }
      ];
    }

    const offset = (page - 1) * limit;

    const { count, rows: apoderados } = await Guardian.findAndCountAll({
      where,
      order: [['apellidoPaterno', 'ASC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    const apoderadosFormateados = apoderados.map(a => ({
      ...a.toJSON(),
      run: a.run ? formatearRUT(`${a.run}${a.dv || ''}`) : ''
    }));

    res.json({
      success: true,
      data: apoderadosFormateados,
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
 * GET /api/guardians/:id
 * Obtener detalle de un apoderado
 */
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const apoderado = await Guardian.findByPk(req.params.id, {
      include: [
        {
          model: Student,
          as: 'estudiantes',
          through: { attributes: ['esPrincipal'] }
        }
      ]
    });

    if (!apoderado) {
      return res.status(404).json({
        success: false,
        mensaje: 'Apoderado no encontrado'
      });
    }

    res.json({
      success: true,
      data: {
        ...apoderado.toJSON(),
        run: apoderado.run ? formatearRUT(`${apoderado.run}${apoderado.dv || ''}`) : ''
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/guardians
 * Crear nuevo apoderado
 */
router.post('/', authenticate, authorize('admin', 'inspeccion', 'secretaria'), async (req, res, next) => {
  try {
    const { error, value } = guardianSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        mensaje: error.details[0].message
      });
    }

    const validacionRUT = validarRUT(value.run);
    if (!validacionRUT.valido) {
      return res.status(400).json({
        success: false,
        mensaje: validacionRUT.mensaje
      });
    }

    const existente = await Guardian.findOne({
      where: { run: validacionRUT.rut }
    });

    if (existente) {
      return res.status(400).json({
        success: false,
        mensaje: 'Ya existe un apoderado con este RUN'
      });
    }

    const apoderado = await Guardian.create({
      ...value,
      run: validacionRUT.rut,
      dv: validacionRUT.dv
    });

    await crearLog(
      req.usuario.id,
      'CREATE',
      'apoderado',
      apodero.id,
      null,
      apodero.toJSON(),
      req
    );

    res.status(201).json({
      success: true,
      mensaje: 'Apoderado creado correctamente',
      data: {
        ...apoderado.toJSON(),
        run: apoderado.run ? formatearRUT(`${apoderado.run}${apoderado.dv || ''}`) : ''
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/guardians/:id
 * Actualizar apoderado
 */
router.put('/:id', authenticate, authorize('admin', 'inspeccion', 'secretaria'), async (req, res, next) => {
  try {
    const apoderado = await Guardian.findByPk(req.params.id);

    if (!apoderado) {
      return res.status(404).json({
        success: false,
        mensaje: 'Apoderado no encontrado'
      });
    }

    const datosAnteriores = apodero.toJSON();

    const { error, value } = guardianSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        mensaje: error.details[0].message
      });
    }

    if (value.run && value.run !== apodero.run) {
      const validacionRUT = validarRUT(value.run);
      if (!validacionRUT.valido) {
        return res.status(400).json({
          success: false,
          mensaje: validacionRUT.mensaje
        });
      }

      const existente = await Guardian.findOne({
        where: { run: validacionRUT.rut, id: { [Op.ne]: req.params.id } }
      });

      if (existente) {
        return res.status(400).json({
          success: false,
          mensaje: 'Ya existe otro apoderado con este RUN'
        });
      }

      value.run = validacionRUT.rut;
      value.dv = validacionRUT.dv;
    }

    await apodero.update(value);

    await crearLog(
      req.usuario.id,
      'UPDATE',
      'apoderado',
      apodero.id,
      datosAnteriores,
      apodero.toJSON(),
      req
    );

    res.json({
      success: true,
      mensaje: 'Apoderado actualizado correctamente',
      data: {
        ...apoderado.toJSON(),
        run: formatearRUT(apoderado.run)
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/guardians/:id
 * Eliminar apoderado
 */
router.delete('/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const apodero = await Guardian.findByPk(req.params.id);

    if (!apodero) {
      return res.status(404).json({
        success: false,
        mensaje: 'Apoderado no encontrado'
      });
    }

    const vinculaciones = await StudentGuardian.count({
      where: { apoderoId: req.params.id }
    });

    if (vinculaciones > 0) {
      return res.status(400).json({
        success: false,
        mensaje: 'No se puede eliminar el apodero porque tiene estudiantes vinculados'
      });
    }

    const datosAnteriores = await apodero.toJSON();

    await apodero.update({ telefono: 'ELIMINADO', email: null });

    await crearLog(
      req.usuario.id,
      'DELETE',
      'apoderado',
      req.params.id,
      datosAnteriores,
      null,
      req
    );

    res.json({
      success: true,
      mensaje: 'Apoderado eliminado correctamente'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
