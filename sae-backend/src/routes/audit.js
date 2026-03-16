/**
 * Rutas de auditoría
 */

const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { AuditLog, User, Student } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');

/**
 * GET /api/audit
 * Listar registros de auditoría (solo admin)
 */
router.get('/', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { page = 1, limit = 50, accion, entidad, usuarioId, fechaDesde, fechaHasta } = req.query;
    const where = {};

    if (accion) where.accion = accion;
    if (entidad) where.entidad = entidad;
    if (usuarioId) where.usuarioId = usuarioId;

    if (fechaDesde || fechaHasta) {
      where.createdAt = {};
      if (fechaDesde) where.createdAt[Op.gte] = new Date(fechaDesde);
      if (fechaHasta) where.createdAt[Op.lte] = new Date(fechaHasta + 'T23:59:59');
    }

    const offset = (page - 1) * limit;
    const { count, rows: logs } = await AuditLog.findAndCountAll({
      where,
      include: [{ model: User, as: 'usuario', attributes: ['id', 'nombres', 'apellidos', 'username'] }],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      success: true,
      data: logs,
      pagination: { total: count, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(count / limit) }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/audit/estudiante/:id
 * Historial de cambios de un estudiante específico
 */
router.get('/estudiante/:id', authenticate, async (req, res, next) => {
  try {
    const estudiante = await Student.findByPk(req.params.id);
    if (!estudiante) {
      return res.status(404).json({ success: false, mensaje: 'Estudiante no encontrado' });
    }

    const logs = await AuditLog.findAll({
      where: { entidad: 'estudiante', entidadId: req.params.id },
      include: [{ model: User, as: 'usuario', attributes: ['id', 'nombres', 'apellidos', 'username'] }],
      order: [['createdAt', 'DESC']]
    });

    res.json({ success: true, data: logs });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
