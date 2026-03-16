/**
 * Rutas de autenticación
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const Joi = require('joi');
const { User } = require('../models');
const { generateToken, authenticate } = require('../middleware/auth');
const { crearLog } = require('../middleware/audit');

// Validación de login
const loginSchema = Joi.object({
  username: Joi.string().required(),
  password: Joi.string().required()
});

/**
 * POST /api/auth/login
 * Iniciar sesión
 */
router.post('/login', async (req, res, next) => {
  try {
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        mensaje: error.details[0].message
      });
    }

    const { username, password } = value;

    const usuario = await User.findOne({ where: { username } });

    if (!usuario) {
      return res.status(401).json({
        success: false,
        mensaje: 'Usuario o contraseña incorrectos'
      });
    }

    if (!usuario.activo) {
      return res.status(401).json({
        success: false,
        mensaje: 'Usuario inactivo'
      });
    }

    const passwordValido = await bcrypt.compare(password, usuario.password);

    if (!passwordValido) {
      return res.status(401).json({
        success: false,
        mensaje: 'Usuario o contraseña incorrectos'
      });
    }

    // Actualizar último acceso
    await usuario.update({ ultimoAcceso: new Date() });

    // Generar token
    const token = generateToken(usuario);

    // Registrar auditoría
    await crearLog(usuario.id, 'LOGIN', 'usuario', usuario.id, null, null, req);

    res.json({
      success: true,
      mensaje: 'Login exitoso',
      data: {
        token,
        usuario: {
          id: usuario.id,
          username: usuario.username,
          nombres: usuario.nombres,
          apellidos: usuario.apellidos,
          rol: usuario.rol,
          email: usuario.email
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/logout
 * Cerrar sesión
 */
router.post('/logout', authenticate, async (req, res, next) => {
  try {
    await crearLog(req.usuario.id, 'LOGOUT', 'usuario', req.usuario.id, null, null, req);

    res.json({
      success: true,
      mensaje: 'Sesión cerrada correctamente'
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/auth/me
 * Obtener usuario actual
 */
router.get('/me', authenticate, async (req, res) => {
  res.json({
    success: true,
    data: {
      id: req.usuario.id,
      username: req.usuario.username,
      nombres: req.usuario.nombres,
      apellidos: req.usuario.apellidos,
      rol: req.usuario.rol,
      email: req.usuario.email
    }
  });
});

module.exports = router;
