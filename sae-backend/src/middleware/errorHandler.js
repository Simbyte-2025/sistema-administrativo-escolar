/**
 * Middleware de manejo de errores
 */

const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Error de validación de Sequelize
  if (err.name === 'SequelizeValidationError') {
    const errores = err.errors.map(e => ({
      campo: e.path,
      mensaje: e.message
    }));
    return res.status(400).json({
      success: false,
      mensaje: 'Error de validación',
      errores
    });
  }

  // Error de clave única de Sequelize
  if (err.name === 'SequelizeUniqueConstraintError') {
    const campo = err.errors[0]?.path || 'campo';
    return res.status(400).json({
      success: false,
      mensaje: `El valor para ${campo} ya existe`,
      errores: err.errors.map(e => ({
        campo: e.path,
        mensaje: e.message
      }))
    });
  }

  // Error de validación de Joi
  if (err.isJoi) {
    return res.status(400).json({
      success: false,
      mensaje: 'Error de validación',
      errores: err.details.map(d => ({
        campo: d.path.join('.'),
        mensaje: d.message
      }))
    });
  }

  // Error genérico
  const statusCode = err.statusCode || 500;
  const mensaje = err.message || 'Error interno del servidor';

  res.status(statusCode).json({
    success: false,
    mensaje,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = errorHandler;
