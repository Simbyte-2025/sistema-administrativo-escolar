/**
 * Rutas de certificados
 */

const express = require('express');
const router = express.Router();
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const { CertificateTemplate, GeneratedCertificate, Student, Course } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const { crearLog } = require('../middleware/audit');
const { formatearRUT } = require('../utils/rut');

/**
 * GET /api/certificates/plantillas
 * Listar plantillas disponibles
 */
router.get('/plantillas', authenticate, async (req, res, next) => {
  try {
    const plantillas = await CertificateTemplate.findAll({
      where: { activa: true },
      order: [['nombre', 'ASC']]
    });

    res.json({
      success: true,
      data: plantillas
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/certificates/plantillas
 * Crear plantilla
 */
router.post('/plantillas', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { nombre, tipo, contenidoHtml, variables } = req.body;

    if (!nombre || !tipo || !contenidoHtml) {
      return res.status(400).json({
        success: false,
        mensaje: 'Faltan campos requeridos'
      });
    }

    const existente = await CertificateTemplate.findOne({
      where: { tipo, activa: true }
    });

    if (existente) {
      await existente.update({ activa: false, version: existente.version + 1 });
    }

    const plantilla = await CertificateTemplate.create({
      nombre,
      tipo,
      contenidoHtml,
      variables: variables || [],
      version: 1,
      activa: true
    });

    await crearLog(
      req.usuario.id,
      'CREATE',
      'plantilla_certificado',
      plantilla.id,
      null,
      { nombre, tipo },
      req
    );

    res.status(201).json({
      success: true,
      mensaje: 'Plantilla creada correctamente',
      data: plantilla
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/certificates/generar
 * Generar certificado en PDF
 */
router.post('/generar', authenticate, async (req, res, next) => {
  try {
    const { estudianteId, plantillaId, datos } = req.body;

    if (!estudianteId || !plantillaId) {
      return res.status(400).json({
        success: false,
        mensaje: 'Faltan parámetros requeridos'
      });
    }

    const estudiante = await Student.findByPk(estudianteId, {
      include: [{ model: Course, as: 'curso' }]
    });

    if (!estudiante) {
      return res.status(404).json({
        success: false,
        mensaje: 'Estudiante no encontrado'
      });
    }

    const plantilla = await CertificateTemplate.findByPk(plantillaId);

    if (!plantilla) {
      return res.status(404).json({
        success: false,
        mensaje: 'Plantilla no encontrada'
      });
    }

    const variables = {
      '{{nombre}}': `${estudiante.nombres} ${estudiante.apellidoPaterno} ${estudiante.apellidoMaterno || ''}`.trim(),
      '{{nombres}}': estudiante.nombres,
      '{{apellidoPaterno}}': estudiante.apellidoPaterno,
      '{{apellidoMaterno}}': estudiante.apellidoMaterno || '',
      '{{run}}': formatearRUT(estudiante.run),
      '{{runSinFormato}}': estudiante.run,
      '{{dv}}': estudiante.dv,
      '{{fechaNacimiento}}': estudiante.fechaNacimiento,
      '{{curso}}': estudiante.curso?.nombre || '',
      '{{nivel}}': estudiante.curso?.nivel || '',
      '{{año}}': estudiante.curso?.año || new Date().getFullYear(),
      '{{fechaActual}}': new Date().toLocaleDateString('es-CL', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      '{{diaActual}}': new Date().getDate(),
      '{{mesActual}}': new Date().toLocaleDateString('es-CL', { month: 'long' }),
      '{{añoActual}}': new Date().getFullYear()
    };

    if (datos) {
      for (const [key, value] of Object.entries(datos)) {
        variables[`{{${key}}}`] = value;
      }
    }

    let htmlContenido = plantilla.contenidoHtml;
    for (const [variable, valor] of Object.entries(variables)) {
      htmlContenido = htmlContenido.replace(new RegExp(variable, 'g'), valor);
    }

    let browser;
    try {
      browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const page = await browser.newPage();
      await page.setContent(htmlContenido, { waitUntil: 'networkidle0' });

      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '20mm', bottom: '20mm', left: '20mm', right: '20mm' }
      });

      await browser.close();

      const uploadsDir = path.join(__dirname, '../../uploads/certificados');
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }

      const nombreArchivo = `certificado_${estudiante.run}_${Date.now()}.pdf`;
      const archivoPath = path.join(uploadsDir, nombreArchivo);
      fs.writeFileSync(archivoPath, pdfBuffer);

      const certificado = await GeneratedCertificate.create({
        estudianteId: estudiante.id,
        plantillaId: plantilla.id,
        datos: { ...variables, ...datos },
        archivoPdf: nombreArchivo
      });

      await crearLog(
        req.usuario.id,
        'CREATE',
        'certificado',
        certificado.id,
        null,
        { estudianteId, plantillaId: plantilla.id, tipo: plantilla.tipo },
        req
      );

      res.json({
        success: true,
        mensaje: 'Certificado generado correctamente',
        data: {
          id: certificado.id,
          estudiante: `${estudiante.nombres} ${estudiante.apellidoPaterno}`,
          plantilla: plantilla.nombre,
          fecha: certificado.createdAt,
          url: `/uploads/certificados/${nombreArchivo}`
        }
      });

    } catch (puppeteerError) {
      if (browser) await browser.close();
      throw puppeteerError;
    }

  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/certificates/historial
 * Historial de certificados generados
 */
router.get('/historial', authenticate, async (req, res, next) => {
  try {
    const { estudianteId } = req.query;

    const where = {};
    if (estudianteId) {
      where.estudianteId = estudianteId;
    }

    const certificados = await GeneratedCertificate.findAll({
      where,
      include: [
        {
          model: Student,
          as: 'estudiante',
          attributes: ['id', 'nombres', 'apellidoPaterno', 'apellidoMaterno', 'run']
        },
        {
          model: CertificateTemplate,
          as: 'plantilla',
          attributes: ['id', 'nombre', 'tipo']
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: 50
    });

    res.json({
      success: true,
      data: certificados
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
