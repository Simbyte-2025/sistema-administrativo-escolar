/**
 * Rutas de importacion de estudiantes desde Excel/CSV.
 * Esta version esta optimizada para la hoja Base_Estudiantes del archivo escolar entregado.
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const XLSX = require('xlsx');
const { Course, Guardian, Student, StudentGuardian } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const { crearLog } = require('../middleware/audit');
const { validarRUT, limpiarRUT, formatearRUT } = require('../utils/rut');

const router = express.Router();

const UPLOADS_DIR = path.join(__dirname, '../../uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `import-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedExt = ['.xlsx', '.xls', '.csv'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedExt.includes(ext)) {
      cb(null, true);
      return;
    }
    cb(new Error('Solo se permiten archivos Excel o CSV'));
  }
});

const IMPORT_COLUMNS = {
  codigoAlumno: 'ID Alumno',
  nombreCompleto: 'Nombre completo',
  run: 'RUT',
  cursoNombre: 'Curso / Nivel',
  fechaNacimiento: 'Fecha de nacimiento',
  edad: 'Edad',
  apoderadoNombre: 'Apoderado',
  telefono: 'Telefono',
  antecedentesSalud: 'Alergias / salud',
  observaciones: 'Observaciones'
};

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function compactSpaces(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function cleanPhone(value) {
  return compactSpaces(value);
}

function splitFullName(fullName) {
  const parts = compactSpaces(fullName).split(' ').filter(Boolean);
  if (parts.length === 0) {
    return { nombres: '', apellidoPaterno: '', apellidoMaterno: '' };
  }
  if (parts.length === 1) {
    return { nombres: parts[0], apellidoPaterno: '', apellidoMaterno: '' };
  }
  if (parts.length === 2) {
    return { nombres: parts[0], apellidoPaterno: parts[1], apellidoMaterno: '' };
  }
  if (parts.length === 3) {
    return { nombres: parts[0], apellidoPaterno: parts[1], apellidoMaterno: parts[2] };
  }

  return {
    nombres: parts.slice(0, parts.length - 2).join(' '),
    apellidoPaterno: parts[parts.length - 2],
    apellidoMaterno: parts[parts.length - 1]
  };
}

function excelSerialToIso(value) {
  const utcDays = Math.floor(value - 25569);
  const utcValue = utcDays * 86400;
  return new Date(utcValue * 1000).toISOString().split('T')[0];
}

function parseDateValue(value) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  if (typeof value === 'number') {
    return excelSerialToIso(value);
  }

  const raw = compactSpaces(value);
  const ddmmyyyyMatch = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (ddmmyyyyMatch) {
    const day = ddmmyyyyMatch[1].padStart(2, '0');
    const month = ddmmyyyyMatch[2].padStart(2, '0');
    const year = ddmmyyyyMatch[3].length === 2 ? `20${ddmmyyyyMatch[3]}` : ddmmyyyyMatch[3];
    return `${year}-${month}-${day}`;
  }

  const asDate = new Date(raw);
  if (!Number.isNaN(asDate.getTime())) {
    return asDate.toISOString().split('T')[0];
  }

  return null;
}

function pickSourceSheet(workbook) {
  const preferred = workbook.SheetNames.find((name) => normalizeText(name) === 'base estudiantes');
  if (preferred) {
    return preferred;
  }

  return workbook.SheetNames.find((name) => normalizeText(name).includes('estudiantes')) || workbook.SheetNames[0];
}

function detectHeaderRow(rows) {
  const requiredTokens = ['rut', 'nombre', 'curso', 'fecha', 'apoderado'];

  for (let index = 0; index < Math.min(rows.length, 15); index += 1) {
    const row = rows[index] || [];
    const normalizedCells = row.map((cell) => normalizeText(cell));
    const joined = normalizedCells.join(' ');
    const matches = requiredTokens.filter((token) => joined.includes(token)).length;
    if (matches >= 3) {
      return index;
    }
  }

  return 0;
}

function buildColumns(headerRow) {
  return headerRow.map((cell) => compactSpaces(cell)).filter(Boolean);
}

function getColumnMap(columns) {
  const mappingRules = {
    codigoAlumno: ['id alumno'],
    nombreCompleto: ['nombre completo', 'nombre estudiante', 'estudiante'],
    run: ['rut', 'run'],
    cursoNombre: ['curso nivel', 'curso', 'nivel'],
    fechaNacimiento: ['fecha de nacimiento', 'fecha nacimiento', 'nacimiento'],
    edad: ['edad'],
    apoderadoNombre: ['apoderado', 'responsable', 'tutor'],
    telefono: ['telefono', 'fono', 'celular'],
    antecedentesSalud: ['alergias salud', 'alergias', 'salud'],
    observaciones: ['observaciones', 'direccion', 'domicilio']
  };

  const mapping = {};

  for (const column of columns) {
    const normalized = normalizeText(column);
    for (const [field, variants] of Object.entries(mappingRules)) {
      if (variants.some((variant) => normalized.includes(variant))) {
        mapping[column] = field;
        break;
      }
    }
  }

  return mapping;
}

function rowsToObjects(rows, columns, headerRowIndex) {
  const dataRows = rows.slice(headerRowIndex + 1);
  const objects = [];

  for (let index = 0; index < dataRows.length; index += 1) {
    const row = dataRows[index] || [];
    const values = row.slice(0, columns.length);
    const hasData = values.some((cell) => compactSpaces(cell) !== '');
    if (!hasData) {
      continue;
    }

    const current = {};
    columns.forEach((column, columnIndex) => {
      current[column] = values[columnIndex] ?? '';
    });
    current.__rowNumber = headerRowIndex + index + 2;
    objects.push(current);
  }

  return objects;
}

function buildOriginalRowData(rawRow, columns) {
  const data = {};
  columns.forEach((column) => {
    data[column] = rawRow[column];
  });
  return data;
}

function parseWorkbook(filePath) {
  const workbook = XLSX.readFile(filePath, { cellDates: false });
  const sourceSheet = pickSourceSheet(workbook);
  const worksheet = workbook.Sheets[sourceSheet];
  const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
  const headerRowIndex = detectHeaderRow(rawRows);
  const columns = buildColumns(rawRows[headerRowIndex] || []);
  const rows = rowsToObjects(rawRows, columns, headerRowIndex);

  return {
    workbook,
    sourceSheet,
    headerRowIndex,
    columns,
    rows
  };
}

function parseGuardianName(fullName) {
  const parts = compactSpaces(fullName).split(' ').filter(Boolean);
  if (parts.length === 0) {
    return { nombres: '', apellidoPaterno: '', apellidoMaterno: '' };
  }
  if (parts.length === 1) {
    return { nombres: parts[0], apellidoPaterno: '.', apellidoMaterno: '' };
  }
  if (parts.length === 2) {
    return { nombres: parts[0], apellidoPaterno: parts[1], apellidoMaterno: '' };
  }

  return {
    nombres: parts.slice(0, parts.length - 2).join(' '),
    apellidoPaterno: parts[parts.length - 2],
    apellidoMaterno: parts[parts.length - 1]
  };
}

function inferCourseLevel(courseName) {
  const normalized = normalizeText(courseName);

  if (normalized.includes('pre kinder') || normalized.includes('prekinder')) return 'Prekinder';
  if (normalized.includes('kinder')) return 'Kinder';
  if (normalized.includes('medio')) return null;
  if (normalized.includes('primero') || normalized.startsWith('1 basico') || normalized.startsWith('1 basico a')) return 'Primero';
  if (normalized.includes('segundo') || normalized.startsWith('2 basico') || normalized.startsWith('2 basico a')) return 'Segundo';
  if (normalized.includes('tercero') || normalized.startsWith('3 basico') || normalized.startsWith('3 basico a')) return 'Tercero';
  if (normalized.includes('cuarto') || normalized.startsWith('4 basico') || normalized.startsWith('4 basico a')) return 'Cuarto';
  if (normalized.includes('quinto') || normalized.startsWith('5 basico') || normalized.startsWith('5 basico a')) return 'Quinto';
  if (normalized.includes('sexto') || normalized.startsWith('6 basico') || normalized.startsWith('6 basico a')) return 'Sexto';
  if (normalized.includes('septimo') || normalized.includes('sptimo') || normalized.startsWith('7 basico') || normalized.startsWith('7 basico a')) return 'Séptimo';
  if (normalized.includes('octavo') || normalized.startsWith('8 basico') || normalized.startsWith('8 basico a')) return 'Octavo';

  return null;
}

function buildCourseName(courseValue, level) {
  const clean = compactSpaces(courseValue);
  if (clean) {
    return clean;
  }

  const fallbackLabels = {
    Prekinder: 'Prekinder',
    Kinder: 'Kinder',
    Primero: 'Primero Basico',
    Segundo: 'Segundo Basico',
    Tercero: 'Tercero Basico',
    Cuarto: 'Cuarto Basico',
    Quinto: 'Quinto Basico',
    Sexto: 'Sexto Basico',
    Séptimo: 'Septimo Basico',
    Octavo: 'Octavo Basico'
  };

  return fallbackLabels[level] || 'Curso sin nombre';
}

async function resolveCourse(rawCourseName, cache) {
  const key = normalizeText(rawCourseName);
  if (cache.has(key)) {
    return { course: cache.get(key), created: false };
  }

  const allCourses = await Course.findAll();
  const inferredLevel = inferCourseLevel(rawCourseName);
  const match = allCourses.find((course) => {
    const normalizedName = normalizeText(course.nombre);
    const normalizedLevel = normalizeText(course.nivel);
    return (
      normalizedName === key ||
      normalizedLevel === key ||
      (inferredLevel && normalizedLevel === normalizeText(inferredLevel)) ||
      normalizedName.includes(key) ||
      key.includes(normalizedName)
    );
  });
  if (match) {
    cache.set(key, match);
    return { course: match, created: false };
  }

  const level = inferredLevel;
  if (!level) {
    throw new Error(`No se pudo determinar el nivel del curso "${rawCourseName}"`);
  }

  const created = await Course.create({
    nombre: buildCourseName(rawCourseName, level),
    nivel: level,
    año: new Date().getFullYear(),
    letra: '',
    profesorJefe: '',
    capacidad: 40,
    estado: 'activo'
  });

  cache.set(key, created);
  return { course: created, created: true };
}

async function resolveGuardian(guardianName, phone, cache) {
  const normalizedName = compactSpaces(guardianName);
  if (!normalizedName) {
    return { guardian: null, created: false };
  }

  const key = `${normalizeText(normalizedName)}|${cleanPhone(phone)}`;
  if (cache.has(key)) {
    return { guardian: cache.get(key), created: false };
  }

  const existing = await Guardian.findOne({
    where: {
      nombres: parseGuardianName(normalizedName).nombres,
      apellidoPaterno: parseGuardianName(normalizedName).apellidoPaterno,
      telefono: cleanPhone(phone) || null
    }
  });

  if (existing) {
    cache.set(key, existing);
    return { guardian: existing, created: false };
  }

  const parsed = parseGuardianName(normalizedName);
  const guardian = await Guardian.create({
    run: null,
    dv: null,
    nombres: parsed.nombres || normalizedName,
    apellidoPaterno: parsed.apellidoPaterno || '.',
    apellidoMaterno: parsed.apellidoMaterno || '',
    parentesco: 'otro',
    telefono: cleanPhone(phone) || 'Sin telefono',
    email: null,
    direccion: null,
    ocupacion: null,
    origenImportacion: 'excel',
    datosIncompletos: true
  });

  cache.set(key, guardian);
  return { guardian, created: true };
}

function normalizePreviewRow(rawRow, mapping) {
  const row = {
    filaOriginal: rawRow.__rowNumber
  };

  Object.entries(mapping).forEach(([column, field]) => {
    row[field] = rawRow[column];
  });

  const nameParts = splitFullName(row.nombreCompleto);
  const cleanRut = compactSpaces(row.run);
  const parsedDate = parseDateValue(row.fechaNacimiento);

  return {
    filaOriginal: rawRow.__rowNumber,
    originalRowData: buildOriginalRowData(rawRow, Object.keys(rawRow).filter((key) => !key.startsWith('__'))),
    codigoAlumno: compactSpaces(row.codigoAlumno),
    nombreCompleto: compactSpaces(row.nombreCompleto),
    nombres: nameParts.nombres,
    apellidoPaterno: nameParts.apellidoPaterno,
    apellidoMaterno: nameParts.apellidoMaterno,
    rut: cleanRut,
    cursoNombre: compactSpaces(row.cursoNombre),
    fechaNacimiento: parsedDate,
    edad: compactSpaces(row.edad),
    apoderadoNombre: compactSpaces(row.apoderadoNombre),
    telefono: cleanPhone(row.telefono),
    antecedentesSalud: compactSpaces(row.antecedentesSalud),
    observaciones: compactSpaces(row.observaciones)
  };
}

function formatFullRut(run, dv) {
  if (!run) return '';
  return formatearRUT(`${run}${dv || ''}`);
}

function buildExistingRowData(student) {
  if (student.datosPlanilla?.columnas) {
    return student.datosPlanilla.columnas;
  }

  const principalGuardian = (student.apoderados || []).find((guardian) => guardian.StudentGuardian?.esPrincipal) || student.apoderados?.[0];
  const fullName = [student.nombres, student.apellidoPaterno, student.apellidoMaterno].filter(Boolean).join(' ');

  return {
    'ID Alumno': student.codigoAlumno || '',
    'Nombre completo': fullName,
    RUT: formatFullRut(student.run, student.dv),
    'Curso / Nivel': student.curso?.nombre || '',
    'Fecha de nacimiento': student.fechaNacimiento || '',
    Edad: '',
    Apoderado: principalGuardian
      ? [principalGuardian.nombres, principalGuardian.apellidoPaterno, principalGuardian.apellidoMaterno].filter(Boolean).join(' ')
      : '',
    'Teléfono': principalGuardian?.telefono || student.telefono || '',
    'Alergias / salud': student.antecedentesSalud || '',
    Observaciones: student.observaciones || ''
  };
}

function compareRowData(existingRowData, incomingRowData, columns) {
  const changedFields = [];

  columns.forEach((column) => {
    const previous = compactSpaces(existingRowData?.[column]);
    const incoming = compactSpaces(incomingRowData?.[column]);
    if (normalizeText(previous) !== normalizeText(incoming)) {
      changedFields.push({
        column,
        before: previous,
        after: incoming
      });
    }
  });

  return changedFields;
}

async function findExistingStudentByRut(run) {
  return Student.findOne({
    where: { run },
    include: [
      { model: Course, as: 'curso', required: false },
      { model: Guardian, as: 'apoderados', through: { attributes: ['esPrincipal'] }, required: false }
    ]
  });
}

router.post(
  '/preview',
  authenticate,
  authorize('admin', 'inspeccion', 'secretaria'),
  upload.single('archivo'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, mensaje: 'Debe subir un archivo' });
      }

      const parsed = parseWorkbook(req.file.path);
      if (!parsed.rows.length) {
        return res.status(400).json({ success: false, mensaje: 'La hoja Base_Estudiantes no contiene datos' });
      }

      const mapping = getColumnMap(parsed.columns);
      const previewRows = parsed.rows.slice(0, 10).map((row) => normalizePreviewRow(row, mapping));
      const warnings = [];
      const duplicateAnalysis = {
        newRecords: 0,
        exactDuplicates: 0,
        changedDuplicates: 0,
        changedSamples: []
      };

      const availableCourses = await Course.findAll();
      const existingCourseNames = new Set(availableCourses.flatMap((course) => [normalizeText(course.nombre), normalizeText(course.nivel)]));
      const missingCourses = [];

      const allDetectedCourses = [...new Set(parsed.rows.map((row) => compactSpaces(row[Object.keys(mapping).find((column) => mapping[column] === 'cursoNombre') || ''])).filter(Boolean))];
      for (const courseName of allDetectedCourses) {
        const key = normalizeText(courseName);
        const inferredLevel = inferCourseLevel(courseName);
        const inferredLevelKey = inferredLevel ? normalizeText(inferredLevel) : '';
        if (!existingCourseNames.has(key) && (!inferredLevelKey || !existingCourseNames.has(inferredLevelKey)) && inferredLevel) {
          missingCourses.push(courseName);
        }
      }

      if (parsed.sourceSheet !== 'Base_Estudiantes') {
        warnings.push(`Se usara la hoja "${parsed.sourceSheet}" porque no se encontro Base_Estudiantes.`);
      }

      if (!Object.values(mapping).includes('run')) {
        warnings.push('No se detecto automaticamente la columna de RUT.');
      }

      for (const rawRow of parsed.rows) {
        const preview = normalizePreviewRow(rawRow, mapping);
        if (!preview.rut) {
          continue;
        }

        const rutValidation = validarRUT(limpiarRUT(preview.rut));
        if (!rutValidation.valido) {
          continue;
        }

        const existingStudent = await findExistingStudentByRut(rutValidation.rut);
        if (!existingStudent) {
          duplicateAnalysis.newRecords += 1;
          continue;
        }

        const changedFields = compareRowData(
          buildExistingRowData(existingStudent),
          preview.originalRowData,
          parsed.columns
        );

        if (changedFields.length === 0) {
          duplicateAnalysis.exactDuplicates += 1;
          continue;
        }

        duplicateAnalysis.changedDuplicates += 1;
        if (duplicateAnalysis.changedSamples.length < 10) {
          duplicateAnalysis.changedSamples.push({
            filaOriginal: preview.filaOriginal,
            rut: formatFullRut(existingStudent.run, existingStudent.dv),
            nombreCompleto: preview.nombreCompleto,
            changedFields
          });
        }
      }

      res.json({
        success: true,
        data: {
          sourceSheet: parsed.sourceSheet,
          headerRow: parsed.headerRowIndex + 1,
          columns: parsed.columns,
          mapping,
          totalRows: parsed.rows.length,
          previewRows,
          detectedCourses: allDetectedCourses,
          missingCourses,
          duplicateAnalysis,
          warnings,
          uploadToken: path.basename(req.file.path),
          camposDisponibles: IMPORT_COLUMNS
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/ejecutar',
  authenticate,
  authorize('admin', 'inspeccion', 'secretaria'),
  async (req, res, next) => {
    try {
      const { uploadToken, duplicateAction = 'skip' } = req.body;
      if (!uploadToken) {
        return res.status(400).json({ success: false, mensaje: 'Falta el uploadToken del archivo validado' });
      }
      if (!['skip', 'update'].includes(duplicateAction)) {
        return res.status(400).json({ success: false, mensaje: 'duplicateAction invalido' });
      }

      const filePath = path.join(UPLOADS_DIR, path.basename(uploadToken));
      if (!fs.existsSync(filePath)) {
        return res.status(400).json({ success: false, mensaje: 'El archivo temporal no existe o ya fue procesado' });
      }

      const parsed = parseWorkbook(filePath);
      const mapping = getColumnMap(parsed.columns);
      const courseCache = new Map();
      const guardianCache = new Map();
      const createdCourseNames = new Set();
      const createdGuardianIds = new Set();
      const distributionByCourse = {};
      const errorsByRow = [];
      let importedStudents = 0;
      let exactDuplicates = 0;
      let changedDuplicatesSkipped = 0;
      let updatedStudents = 0;

      for (const rawRow of parsed.rows) {
        const preview = normalizePreviewRow(rawRow, mapping);
        try {
          if (!preview.rut) {
            throw new Error('La fila no contiene RUT');
          }

          if (!preview.nombreCompleto) {
            throw new Error('La fila no contiene nombre completo');
          }

          if (!preview.cursoNombre) {
            throw new Error('La fila no contiene Curso / Nivel');
          }

          const rutValidation = validarRUT(limpiarRUT(preview.rut));
          if (!rutValidation.valido) {
            throw new Error(`RUT invalido: ${rutValidation.mensaje}`);
          }

          const parsedName = splitFullName(preview.nombreCompleto);
          if (!parsedName.nombres || !parsedName.apellidoPaterno) {
            throw new Error('No se pudo separar correctamente el nombre completo');
          }

          const fechaNacimiento = parseDateValue(preview.fechaNacimiento);
          if (!fechaNacimiento) {
            throw new Error('Fecha de nacimiento invalida');
          }

          const existingStudent = await findExistingStudentByRut(rutValidation.rut);
          if (existingStudent) {
            const changedFields = compareRowData(
              buildExistingRowData(existingStudent),
              preview.originalRowData,
              parsed.columns
            );

            if (changedFields.length === 0) {
              exactDuplicates += 1;
              continue;
            }

            if (duplicateAction === 'skip') {
              changedDuplicatesSkipped += 1;
              continue;
            }

            const { course, created: courseCreated } = await resolveCourse(preview.cursoNombre, courseCache);
            if (courseCreated) {
              createdCourseNames.add(course.nombre);
            }

            await existingStudent.update({
              dv: rutValidation.dv,
              codigoAlumno: preview.codigoAlumno || null,
              nombres: parsedName.nombres,
              apellidoPaterno: parsedName.apellidoPaterno,
              apellidoMaterno: parsedName.apellidoMaterno || '',
              fechaNacimiento,
              telefono: preview.telefono || null,
              observaciones: preview.observaciones || null,
              antecedentesSalud: preview.antecedentesSalud || null,
              datosPlanilla: {
                hoja: parsed.sourceSheet,
                filaOriginal: preview.filaOriginal,
                columnas: preview.originalRowData
              },
              cursoId: course.id
            });

            const { guardian, created: guardianCreated } = await resolveGuardian(preview.apoderadoNombre, preview.telefono, guardianCache);
            if (guardian) {
              if (guardianCreated) {
                createdGuardianIds.add(guardian.id);
              }

              await StudentGuardian.findOrCreate({
                where: {
                  estudianteId: existingStudent.id,
                  apoderoId: guardian.id
                },
                defaults: {
                  esPrincipal: true
                }
              });
            }

            updatedStudents += 1;
            distributionByCourse[course.nombre] = (distributionByCourse[course.nombre] || 0) + 1;
            continue;
          }

          const { course, created: courseCreated } = await resolveCourse(preview.cursoNombre, courseCache);
          if (courseCreated) {
            createdCourseNames.add(course.nombre);
          }

          const student = await Student.create({
            run: rutValidation.rut,
            dv: rutValidation.dv,
            codigoAlumno: preview.codigoAlumno || null,
            nombres: parsedName.nombres,
            apellidoPaterno: parsedName.apellidoPaterno,
            apellidoMaterno: parsedName.apellidoMaterno || '',
            fechaNacimiento,
            genero: null,
            domicilio: null,
            comuna: null,
            region: null,
            telefono: preview.telefono || null,
            email: null,
            estado: 'activo',
            observaciones: preview.observaciones || null,
            antecedentesSalud: preview.antecedentesSalud || null,
            datosPlanilla: {
              hoja: parsed.sourceSheet,
              filaOriginal: preview.filaOriginal,
              columnas: preview.originalRowData
            },
            fechaMatricula: new Date().toISOString().split('T')[0],
            cursoId: course.id
          });

          const { guardian, created: guardianCreated } = await resolveGuardian(preview.apoderadoNombre, preview.telefono, guardianCache);
          if (guardian) {
            if (guardianCreated) {
              createdGuardianIds.add(guardian.id);
            }

            await StudentGuardian.findOrCreate({
              where: {
                estudianteId: student.id,
                apoderoId: guardian.id
              },
              defaults: {
                esPrincipal: true
              }
            });
          }

          importedStudents += 1;
          distributionByCourse[course.nombre] = (distributionByCourse[course.nombre] || 0) + 1;
        } catch (error) {
          errorsByRow.push({
            fila: preview.filaOriginal,
            error: error.message
          });
        }
      }

      await crearLog(
        req.usuario.id,
        'IMPORT',
        'estudiante',
        null,
        null,
        {
          archivo: uploadToken,
          hojaFuente: parsed.sourceSheet,
          totalFilas: parsed.rows.length,
          importedStudents,
          createdCourses: createdCourseNames.size,
          createdGuardians: createdGuardianIds.size,
          exactDuplicates,
          changedDuplicatesSkipped,
          updatedStudents,
          duplicateAction
        },
        req
      );

      try {
        fs.unlinkSync(filePath);
      } catch (unlinkError) {
        console.error('No se pudo eliminar el archivo temporal:', unlinkError);
      }

      res.json({
        success: true,
        mensaje: `Importacion completada: ${importedStudents} estudiantes importados`,
        data: {
          importedStudents,
          updatedStudents,
          createdCourses: [...createdCourseNames],
          createdGuardians: createdGuardianIds.size,
          exactDuplicates,
          changedDuplicatesSkipped,
          errorsByRow,
          distributionByCourse
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get('/plantilla', authenticate, async (req, res) => {
  const plantilla = [
    {
      'ID Alumno': 'PRE1',
      'Nombre completo': 'Juan Perez Soto',
      RUT: '12.345.678-5',
      'Curso / Nivel': 'Pre-Kinder',
      'Fecha de nacimiento': '24-5-2021',
      Edad: '4',
      Apoderado: 'Maria Soto Perez',
      Telefono: '987654321',
      'Alergias / salud': 'N/A',
      Observaciones: 'Direccion o notas administrativas'
    }
  ];

  const worksheet = XLSX.utils.json_to_sheet(plantilla);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Base_Estudiantes');

  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=plantilla_base_estudiantes.xlsx');
  res.send(buffer);
});

module.exports = router;
