/**
 * Rutas de utilidades
 */

const express = require('express');
const router = express.Router();
const { validarRUT, formatearRUT, limpiarRUT } = require('../utils/rut');

/**
 * GET /api/utilidades/enlaces
 * Listar enlaces a trámites ministeriales
 */
router.get('/enlaces', (req, res) => {
  const enlaces = [
    {
      id: 1,
      nombre: 'SIGE - Sistema de Información General de Estudiantes',
      descripcion: 'Sistema oficial del Ministerio de Educación para la gestión de estudiantes',
      url: 'https://sige.mineduc.cl/',
      categoria: 'ministerial'
    },
    {
      id: 2,
      nombre: 'MINEDUC - Ministerio de Educación',
      descripcion: 'Sitio oficial del Ministerio de Educación de Chile',
      url: 'https://www.mineduc.cl/',
      categoria: 'ministerial'
    },
    {
      id: 3,
      nombre: 'Certificado de Alumno Regular',
      descripcion: 'Información sobre cómo obtener certificado de alumno regular',
      url: 'https://www.mineduc.cl/alumno-regular/',
      categoria: 'tramites'
    },
    {
      id: 4,
      nombre: 'Becas y Subvenciones',
      descripcion: 'Información sobre becas y ayudas estudiantiles',
      url: 'https://www.beneficiosestudiantiles.cl/',
      categoria: 'tramites'
    },
    {
      id: 5,
      nombre: 'SIMPLE - Sistema de Matrícula',
      descripcion: 'Sistema de matrícula escolar',
      url: 'https://matricula.mineduc.cl/',
      categoria: 'ministerial'
    }
  ];

  res.json({
    success: true,
    data: enlaces
  });
});

/**
 * GET /api/utilidades/validar-rut/:rut
 * Validar RUT chileno
 */
router.get('/validar-rut/:rut', (req, res) => {
  const { rut } = req.params;
  const resultado = validarRUT(rut);

  res.json({
    success: resultado.valido,
    mensaje: resultado.mensaje,
    data: resultado.valido ? {
      rut: formatearRUT(resultado.rut),
      rutSinFormato: resultado.rut,
      dv: resultado.dv,
      valido: true
    } : null
  });
});

/**
 * GET /api/utilidades/niveles
 * Listar niveles educativos disponibles
 */
router.get('/niveles', (req, res) => {
  const niveles = [
    { valor: 'Prekinder', label: 'Prekinder', categoria: 'preescolar' },
    { valor: 'Kinder', label: 'Kinder', categoria: 'preescolar' },
    { valor: 'Primero', label: '1 Basico', categoria: 'basica' },
    { valor: 'Segundo', label: '2 Basico', categoria: 'basica' },
    { valor: 'Tercero', label: '3 Basico', categoria: 'basica' },
    { valor: 'Cuarto', label: '4 Basico', categoria: 'basica' },
    { valor: 'Quinto', label: '5 Basico', categoria: 'basica' },
    { valor: 'Sexto', label: '6 Basico', categoria: 'basica' },
    { valor: 'Séptimo', label: '7 Basico', categoria: 'basica' },
    { valor: 'Octavo', label: '8 Basico', categoria: 'basica' }
  ];

  res.json({
    success: true,
    data: niveles
  });
});

module.exports = router;
