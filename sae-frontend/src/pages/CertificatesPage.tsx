import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';

export function CertificatesPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [plantillas, setPlantillas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedPlantilla, setSelectedPlantilla] = useState('');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [studentsRes, plantillasRes] = await Promise.all([
        api.getStudents({ limit: 1000 }),
        api.getPlantillas()
      ]);
      setStudents(studentsRes.data?.filter((s: any) => s.estado === 'activo') || []);
      setPlantillas(plantillasRes.data || []);
      if (plantillasRes.data?.length > 0) {
        setSelectedPlantilla(plantillasRes.data[0].id);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedStudent || !selectedPlantilla) {
      alert('Por favor seleccione un estudiante y una plantilla');
      return;
    }

    setGenerating(true);
    setResult(null);

    try {
      const res = await api.generarCertificado(selectedStudent, selectedPlantilla);
      setResult(res.data);
    } catch (error: any) {
      alert(error.message || 'Error al generar certificado');
    } finally {
      setGenerating(false);
    }
  };

  const openCertificate = (url: string) => {
    window.open(url, '_blank');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Certificados</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Generate Certificate */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Generar Certificado</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Seleccionar Estudiante
              </label>
              <select
                value={selectedStudent}
                onChange={(e) => setSelectedStudent(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Seleccionar estudiante...</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.apellidoPaterno} {s.apellidoMaterno}, {s.nombres} - {s.curso?.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tipo de Certificado
              </label>
              <select
                value={selectedPlantilla}
                onChange={(e) => setSelectedPlantilla(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                {plantillas.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
              </select>
            </div>

            <button
              onClick={handleGenerate}
              disabled={generating || !selectedStudent || !selectedPlantilla}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {generating ? 'Generando...' : 'Generar Certificado'}
            </button>
          </div>

          {result && (
            <div className="mt-6 p-4 bg-green-50 rounded-lg">
              <div className="flex items-center gap-2 text-green-800 font-medium mb-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Certificado generado exitosamente
              </div>
              <p className="text-sm text-green-700 mb-3">
                Estudiante: {result.estudiante}
              </p>
              <button
                onClick={() => openCertificate(result.url)}
                className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
                Abrir PDF
              </button>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Información</h2>
          <div className="prose prose-sm text-gray-600">
            <p>El sistema permite generar certificados escolares en formato PDF utilizando plantillas personalizables.</p>
            <h3 className="font-medium text-gray-900 mt-4 mb-2">Certificados disponibles:</h3>
            <ul className="list-disc pl-4 space-y-1">
              {plantillas.map((p) => (
                <li key={p.id}>{p.nombre}</li>
              ))}
            </ul>
            <p className="mt-4 text-sm">Los certificados se generan automáticamente con los datos actuales del estudiante en el sistema.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
