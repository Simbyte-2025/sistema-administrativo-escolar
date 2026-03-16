import React, { useRef, useState } from 'react';
import { api } from '../lib/api';

type DuplicateAction = 'skip' | 'update';

export function ImportPage() {
  const [step, setStep] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setPreview(null);
    setResult(null);
    setLoading(true);

    try {
      const res = await api.previewImport(selectedFile);
      setPreview(res.data);
      setStep(2);
    } catch (error: any) {
      alert(error.message || 'Error al procesar el archivo.');
    } finally {
      setLoading(false);
    }
  };

  const runImport = async (duplicateAction: DuplicateAction) => {
    if (!preview?.uploadToken) {
      alert('Primero debe generar una vista previa valida.');
      return;
    }

    setLoading(true);
    setShowDecisionModal(false);

    try {
      const res = await api.executeImport(preview.uploadToken, duplicateAction);
      setResult(res.data);
      setStep(3);
    } catch (error: any) {
      alert(error.message || 'Error al ejecutar la importacion.');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    const changedDuplicates = preview?.duplicateAnalysis?.changedDuplicates || 0;
    if (changedDuplicates > 0) {
      setShowDecisionModal(true);
      return;
    }

    await runImport('skip');
  };

  const downloadPlantilla = async () => {
    try {
      const blob = await api.getPlantillaImport();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'plantilla_base_estudiantes.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      alert('Error al descargar plantilla');
    }
  };

  const duplicateAnalysis = preview?.duplicateAnalysis || {
    newRecords: 0,
    exactDuplicates: 0,
    changedDuplicates: 0,
    changedSamples: []
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Importar Estudiantes</h1>

      <div className="flex items-center justify-center mb-8">
        {[1, 2, 3].map((s) => (
          <React.Fragment key={s}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
              step >= s ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
            }`}>
              {s}
            </div>
            {s < 3 && <div className={`w-24 h-1 ${step > s ? 'bg-blue-600' : 'bg-gray-200'}`} />}
          </React.Fragment>
        ))}
      </div>

      {step === 1 && (
        <div className="bg-white rounded-xl shadow-sm p-8">
          <div className="text-center mb-8">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Seleccionar archivo</h2>
            <p className="text-gray-500 mb-6">Sube un archivo Excel o CSV con la hoja Base_Estudiantes.</p>

            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              {loading ? 'Procesando...' : 'Seleccionar Archivo'}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div className="border-t border-gray-200 pt-6">
            <button onClick={downloadPlantilla} className="text-blue-600 hover:text-blue-700 text-sm font-medium">
              Descargar plantilla de ejemplo
            </button>
          </div>
        </div>
      )}

      {step === 2 && preview && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Confirmar importacion</h2>

            <div className="bg-blue-50 rounded-lg p-4 mb-4 text-sm text-blue-800">
              <p><strong>Archivo:</strong> {file?.name}</p>
              <p><strong>Hoja fuente:</strong> {preview.sourceSheet}</p>
              <p><strong>Fila de encabezados:</strong> {preview.headerRow}</p>
              <p><strong>Total de registros:</strong> {preview.totalRows}</p>
              <p><strong>Columnas detectadas:</strong> {preview.columns?.length || 0}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="bg-green-50 rounded-lg p-4">
                <p className="text-sm text-green-700">Nuevos</p>
                <p className="text-2xl font-bold text-green-800">{duplicateAnalysis.newRecords}</p>
              </div>
              <div className="bg-yellow-50 rounded-lg p-4">
                <p className="text-sm text-yellow-700">Duplicados exactos</p>
                <p className="text-2xl font-bold text-yellow-800">{duplicateAnalysis.exactDuplicates}</p>
              </div>
              <div className="bg-orange-50 rounded-lg p-4">
                <p className="text-sm text-orange-700">Duplicados con cambios</p>
                <p className="text-2xl font-bold text-orange-800">{duplicateAnalysis.changedDuplicates}</p>
              </div>
            </div>

            {duplicateAnalysis.changedSamples?.length > 0 && (
              <div className="bg-orange-50 rounded-lg p-4 mb-4">
                <h3 className="text-sm font-medium text-orange-800 mb-2">Cambios detectados en registros existentes</h3>
                <div className="space-y-3 text-sm text-orange-900">
                  {duplicateAnalysis.changedSamples.slice(0, 5).map((sample: any) => (
                    <div key={`${sample.filaOriginal}-${sample.rut}`} className="border border-orange-200 rounded-lg p-3 bg-white">
                      <p><strong>Fila {sample.filaOriginal}</strong> - {sample.rut} - {sample.nombreCompleto}</p>
                      <ul className="mt-2 text-xs text-orange-700 space-y-1">
                        {sample.changedFields.slice(0, 4).map((field: any) => (
                          <li key={field.column}>
                            <strong>{field.column}</strong>: "{field.before || '-'}" {'->'} "{field.after || '-'}"
                          </li>
                        ))}
                        {sample.changedFields.length > 4 && <li>...y {sample.changedFields.length - 4} cambios mas</li>}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {preview.detectedCourses?.length > 0 && (
              <div className="bg-yellow-50 rounded-lg p-4 mb-4 text-sm text-yellow-800">
                <p className="font-medium mb-2">
                  La planilla contiene {preview.detectedCourses.length} cursos. El sistema resolvera o creara los faltantes automaticamente.
                </p>
                <p><strong>Cursos detectados:</strong> {preview.detectedCourses.join(', ')}</p>
                {preview.missingCourses?.length > 0 && (
                  <p className="mt-2"><strong>Cursos a crear:</strong> {preview.missingCourses.join(', ')}</p>
                )}
              </div>
            )}

            {preview.warnings?.length > 0 && (
              <div className="bg-orange-50 rounded-lg p-4 mb-4">
                <h3 className="text-sm font-medium text-orange-800 mb-2">Advertencias</h3>
                <ul className="text-sm text-orange-700 space-y-1">
                  {preview.warnings.map((warning: string, idx: number) => (
                    <li key={idx}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-900 mb-2">Mapeo detectado</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-gray-700">
                {Object.entries(preview.mapping || {}).map(([column, field]) => (
                  <div key={column}>
                    <strong>{column}</strong>: {String(field)}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900">Vista previa</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left font-medium text-gray-500">Fila</th>
                    <th className="px-4 py-2 text-left font-medium text-gray-500">RUT</th>
                    <th className="px-4 py-2 text-left font-medium text-gray-500">Nombres</th>
                    <th className="px-4 py-2 text-left font-medium text-gray-500">Apellido Paterno</th>
                    <th className="px-4 py-2 text-left font-medium text-gray-500">Apellido Materno</th>
                    <th className="px-4 py-2 text-left font-medium text-gray-500">Curso</th>
                    <th className="px-4 py-2 text-left font-medium text-gray-500">Apoderado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {preview.previewRows?.map((row: any, idx: number) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="px-4 py-2 text-gray-500">{row.filaOriginal}</td>
                      <td className="px-4 py-2 font-mono">{row.rut || '-'}</td>
                      <td className="px-4 py-2">{row.nombres || '-'}</td>
                      <td className="px-4 py-2">{row.apellidoPaterno || '-'}</td>
                      <td className="px-4 py-2">{row.apellidoMaterno || '-'}</td>
                      <td className="px-4 py-2">{row.cursoNombre || '-'}</td>
                      <td className="px-4 py-2">{row.apoderadoNombre || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={() => {
                setStep(1);
                setFile(null);
                setPreview(null);
                setShowDecisionModal(false);
              }}
              className="px-6 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cambiar archivo
            </button>
            <button
              onClick={handleImport}
              disabled={loading || !preview.uploadToken}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              {loading ? 'Importando...' : 'Continuar importacion'}
            </button>
          </div>
        </div>
      )}

      {step === 3 && result && (
        <div className="bg-white rounded-xl shadow-sm p-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Importacion completada</h2>
            <p className="text-3xl font-bold text-green-600 mb-2">{result.importedStudents || 0}</p>
            <p className="text-gray-500 mb-6">estudiantes nuevos importados</p>

            {result.updatedStudents > 0 && (
              <p className="text-blue-700 mb-3">{result.updatedStudents} estudiantes existentes actualizados</p>
            )}

            {result.exactDuplicates > 0 && (
              <p className="text-yellow-700 mb-3">{result.exactDuplicates} duplicados exactos omitidos</p>
            )}

            {result.changedDuplicatesSkipped > 0 && (
              <p className="text-orange-700 mb-3">{result.changedDuplicatesSkipped} duplicados con cambios omitidos</p>
            )}

            {result.errorsByRow?.length > 0 && (
              <div className="text-left bg-red-50 rounded-lg p-4 mb-6">
                <h3 className="font-medium text-red-800 mb-2">Errores encontrados</h3>
                <ul className="text-sm text-red-600 space-y-1">
                  {result.errorsByRow.slice(0, 5).map((err: any, idx: number) => (
                    <li key={idx}>Fila {err.fila}: {err.error}</li>
                  ))}
                  {result.errorsByRow.length > 5 && <li>...y {result.errorsByRow.length - 5} errores mas</li>}
                </ul>
              </div>
            )}

            {result.createdCourses?.length > 0 && (
              <p className="text-sm text-blue-700 mb-2">
                Cursos creados automaticamente: {result.createdCourses.join(', ')}
              </p>
            )}

            {result.createdGuardians > 0 && (
              <p className="text-sm text-gray-600 mb-6">Apoderados basicos creados: {result.createdGuardians}</p>
            )}

            {result.distributionByCourse && Object.keys(result.distributionByCourse).length > 0 && (
              <div className="text-left bg-blue-50 rounded-lg p-4 mb-6">
                <h3 className="font-medium text-blue-800 mb-2">Distribucion por curso</h3>
                <ul className="text-sm text-blue-700 space-y-1">
                  {Object.entries(result.distributionByCourse).map(([course, count]) => (
                    <li key={course}>
                      <strong>{course}</strong>: {String(count)} registros afectados
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <button
              onClick={() => {
                setStep(1);
                setFile(null);
                setPreview(null);
                setResult(null);
                setShowDecisionModal(false);
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
            >
              Importar mas
            </button>
          </div>
        </div>
      )}

      {showDecisionModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-3">Se detectaron duplicados con cambios</h2>
            <p className="text-sm text-gray-600 mb-4">
              Hay {duplicateAnalysis.changedDuplicates} estudiantes ya existentes con diferencias en una o mas columnas de la planilla.
            </p>
            <p className="text-sm text-gray-600 mb-6">
              Elige como quieres continuar. El sistema nunca duplicara estudiantes con el mismo RUT.
            </p>

            <div className="space-y-3">
              <button
                onClick={() => runImport('skip')}
                disabled={loading}
                className="w-full text-left border border-gray-200 rounded-xl p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="font-medium text-gray-900">Omitir duplicados con cambios</div>
                <div className="text-sm text-gray-600">
                  Importa solo los nuevos y deja intactos los registros ya existentes.
                </div>
              </button>

              <button
                onClick={() => runImport('update')}
                disabled={loading}
                className="w-full text-left border border-blue-200 bg-blue-50 rounded-xl p-4 hover:bg-blue-100 transition-colors"
              >
                <div className="font-medium text-blue-900">Actualizar duplicados con cambios</div>
                <div className="text-sm text-blue-700">
                  Actualiza los estudiantes existentes con los valores nuevos de la planilla y conserva un solo registro.
                </div>
              </button>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowDecisionModal(false)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
