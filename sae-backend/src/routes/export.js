/**
 * Rutas de exportación
 */

const express = require('express');
const router = express.Router();
const XLSX = require('xlsx');
const { Student, Course, Guardian, StudentGuardian } = require('../models');
const { authenticate } = require('../middleware/auth');
const { crearLog } = require('../middleware/audit');
const { formatearRUT } = require('../utils/rut');

/**
 * GET /api/export/curso/:id
 * Exportar estudiantes de un curso a Excel
 */
router.get('/curso/:id', authenticate, async (req, res, next) => {
  try {
    const curso = await Course.findByPk(req.params.id);

    if (!curso) {
      return res.status(404).json({
        success: false,
        mensaje: 'Curso no encontrado'
      });
    }

    const estudiantes = await Student.findAll({
      where: { cursoId: req.params.id }
    });

    if (!estudiantes || estudiantes.length === 0) {
      return res.status(400).json({
        success: false,
        mensaje: 'El curso no tiene estudiantes'
      });
    }

    const datos = [];

    for (const estudiante of estudiantes) {
      const vinculaciones = await StudentGuardian.findAll({
        where: { estudianteId: estudiante.id }
      });

      const apoderadoPrincipal = vinculaciones.find(v => v.esPrincipal);

      datos.push({
        RUN: formatearRUT(`${estudiante.run}${estudiante.dv}`),
        'Apellido Paterno': estudiante.apellidoPaterno,
        'Apellido Materno': estudiante.apellidoMaterno || '',
        Nombres: estudiante.nombres,
        'Fecha de Nacimiento': estudiante.fechaNacimiento,
        Género: estudiante.genero || '',
        Domicilio: estudiante.domicilio || '',
        Comuna: estudiante.comuna || '',
        Región: estudiante.region || '',
        Teléfono: estudiante.telefono || '',
        Email: estudiante.email || '',
        Estado: estudiante.estado,
        'Fecha Matrícula': estudiante.fechaMatricula || '',
        Observaciones: estudiante.observaciones || ''
      });
    }

    const worksheet = XLSX.utils.json_to_sheet(datos);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Estudiantes');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    await crearLog(
      req.usuario.id,
      'EXPORT',
      'estudiante',
      null,
      null,
      { tipo: 'exportar_curso', cursoId: req.params.id, cantidad: datos.length },
      req
    );

    const nombreArchivo = `estudiantes_${curso.nivel}_${curso.año}_${curso.letra || ''}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(nombreArchivo)}"`);
    res.send(buffer);

  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/export/estudiante/:id
 * Exportar ficha individual de estudiante
 */
router.get('/estudiante/:id', authenticate, async (req, res, next) => {
  try {
    const { formato = 'xlsx' } = req.query;

    const estudiante = await Student.findByPk(req.params.id, {
      include: [
        { model: Course, as: 'curso', attributes: ['id', 'nombre', 'nivel', 'año'] },
        {
          model: Guardian,
          as: 'apoderados',
          through: { attributes: ['esPrincipal'] }
        }
      ]
    });

    if (!estudiante) {
      return res.status(404).json({
        success: false,
        mensaje: 'Estudiante no encontrado'
      });
    }

    const workbook = XLSX.utils.book_new();

    const datosEstudiante = [
      { Campo: 'RUN', Valor: formatearRUT(`${estudiante.run}${estudiante.dv}`) },
      { Campo: 'Apellido Paterno', Valor: estudiante.apellidoPaterno },
      { Campo: 'Apellido Materno', Valor: estudiante.apellidoMaterno || '' },
      { Campo: 'Nombres', Valor: estudiante.nombres },
      { Campo: 'Fecha de Nacimiento', Valor: estudiante.fechaNacimiento },
      { Campo: 'Género', Valor: estudiante.genero || '' },
      { Campo: 'Domicilio', Valor: estudiante.domicilio || '' },
      { Campo: 'Comuna', Valor: estudiante.comuna || '' },
      { Campo: 'Región', Valor: estudiante.region || '' },
      { Campo: 'Teléfono', Valor: estudiante.telefono || '' },
      { Campo: 'Email', Valor: estudiante.email || '' },
      { Campo: 'Estado', Valor: estudiante.estado }
    ];

    const ws1 = XLSX.utils.json_to_sheet(datosEstudiante);
    XLSX.utils.book_append_sheet(workbook, ws1, 'Datos Personales');

    const datosCurso = [
      { Campo: 'Curso', Valor: estudiante.curso?.nombre || '' },
      { Campo: 'Nivel', Valor: estudiante.curso?.nivel || '' },
      { Campo: 'Año', Valor: estudiante.curso?.año || '' }
    ];

    const ws2 = XLSX.utils.json_to_sheet(datosCurso);
    XLSX.utils.book_append_sheet(workbook, ws2, 'Curso');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    await crearLog(
      req.usuario.id,
      'EXPORT',
      'estudiante',
      req.params.id,
      null,
      { tipo: 'ficha_individual', formato },
      req
    );

    const nombreArchivo = `ficha_${estudiante.apellidoPaterno}_${estudiante.nombres}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(nombreArchivo)}"`);
    res.send(buffer);

  } catch (error) {
    next(error);
  }
});

module.exports = router;
