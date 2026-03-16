/**
 * Middleware de auditoría
 */

const { AuditLog } = require('../models');

/**
 * Crea un registro de auditoría
 */
const crearLog = async (usuarioId, accion, entidad, entidadId, datosAnteriores = null, datosNuevos = null, req = null) => {
  try {
    await AuditLog.create({
      usuarioId,
      accion,
      entidad,
      entidadId,
      datosAnteriores,
      datosNuevos,
      ip: req ? (req.ip || req.connection?.remoteAddress || 'unknown') : 'unknown',
      userAgent: req ? (req.get('User-Agent') || 'unknown') : 'unknown'
    });
  } catch (error) {
    console.error('Error al crear log de auditoría:', error);
  }
};

module.exports = {
  crearLog
};
