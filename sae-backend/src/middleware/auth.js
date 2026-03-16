/**
 * Middleware de autenticación JWT
 */

const jwt = require('jsonwebtoken');
const { User } = require('../models');

const JWT_SECRET = process.env.JWT_SECRET || 'sae_jwt_secret_key_2024_seguro';

/**
 * Verifica el token JWT y añade el usuario a la solicitud
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        mensaje: 'Token de autenticación no proporcionado'
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    const usuario = await User.findByPk(decoded.id, {
      attributes: { exclude: ['password'] }
    });

    if (!usuario || !usuario.activo) {
      return res.status(401).json({
        success: false,
        mensaje: 'Usuario no encontrado o inactivo'
      });
    }

    req.usuario = usuario;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        mensaje: 'Token de autenticación expirado'
      });
    }
    return res.status(401).json({
      success: false,
      mensaje: 'Token de autenticación inválido'
    });
  }
};

/**
 * Verifica que el usuario tenga el rol requerido
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({
        success: false,
        mensaje: 'Usuario no autenticado'
      });
    }

    if (!roles.includes(req.usuario.rol)) {
      return res.status(403).json({
        success: false,
        mensaje: 'No tienes permiso para realizar esta acción'
      });
    }

    next();
  };
};

/**
 * Genera un token JWT
 */
const generateToken = (usuario) => {
  const payload = {
    id: usuario.id,
    username: usuario.username,
    rol: usuario.rol
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h'
  });
};

module.exports = {
  authenticate,
  authorize,
  generateToken,
  JWT_SECRET
};
