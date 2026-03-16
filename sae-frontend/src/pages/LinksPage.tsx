import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';

export function LinksPage() {
  const [links, setLinks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLinks();
  }, []);

  const loadLinks = async () => {
    try {
      const res = await api.getEnlaces();
      setLinks(res.data || []);
    } catch (error) {
      console.error('Error loading links:', error);
    } finally {
      setLoading(false);
    }
  };

  const categoryColors: Record<string, string> = {
    ministerial: 'bg-blue-100 text-blue-800',
    tramites: 'bg-green-100 text-green-800',
    local: 'bg-purple-100 text-purple-800',
    plataforma: 'bg-yellow-100 text-yellow-800'
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Enlaces Institucionales</h1>

      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <p className="text-gray-600">
          Acceso directo a portales y sistemas oficiales del Ministerio de Educación de Chile.
          Estos enlaces le permitirán realizar trámites y consultas en los sistemas externos.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {links.map((link) => (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow group"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${categoryColors[link.categoria] || 'bg-gray-100 text-gray-800'}`}>
                      {link.categoria}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                    {link.nombre}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">{link.descripcion}</p>
                </div>
                <svg className="w-5 h-5 text-gray-400 group-hover:text-blue-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </div>
            </a>
          ))}
        </div>
      )}

      <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <svg className="w-5 h-5 text-yellow-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <p className="text-sm text-yellow-800 font-medium">Nota Importante</p>
            <p className="text-sm text-yellow-700 mt-1">
              Estos enlaces son externos al sistema administrativo escolar. Al hacer clic, será redirigido a los portales oficiales del Ministerio de Educación. Asegúrese de verificar la información directamente en los sitios gubernamentales.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
