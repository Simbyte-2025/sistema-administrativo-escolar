const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
const TOKEN_KEY = 'sae_token';

type RequestOptions = {
  method?: string;
  body?: BodyInit | null;
  headers?: Record<string, string>;
  isBlob?: boolean;
};

class ApiService {
  setToken(token: string | null) {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      return;
    }
    localStorage.removeItem(TOKEN_KEY);
  }

  getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  private async request(path: string, options: RequestOptions = {}) {
    const token = this.getToken();
    const headers = new Headers(options.headers || {});

    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body
    });

    if (options.isBlob) {
      if (!response.ok) {
        throw new Error('No se pudo descargar el archivo');
      }
      return response.blob();
    }

    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload?.success) {
      throw new Error(payload?.mensaje || 'Ocurrio un error al comunicarse con el servidor');
    }

    return payload;
  }

  private withQuery(path: string, params?: Record<string, unknown>) {
    const url = new URL(path, 'http://local.test');
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
    return `${path}${url.search}`;
  }

  async login(username: string, password: string) {
    const payload = await this.request('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    if (payload.data?.token) {
      this.setToken(payload.data.token);
    }

    return payload;
  }

  async logout() {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } finally {
      this.setToken(null);
    }

    return { success: true };
  }

  async getMe() {
    return this.request('/auth/me');
  }

  async getStudents(params?: { page?: number; limit?: number; curso?: string; estado?: string; search?: string }) {
    return this.request(this.withQuery('/students', params));
  }

  async deleteStudent(id: string) {
    return this.request(`/students/${id}`, { method: 'DELETE' });
  }

  async getCourses(params?: { año?: number; estado?: string }) {
    return this.request(this.withQuery('/courses', params));
  }

  async getGuardians(params?: { page?: number; limit?: number; search?: string }) {
    return this.request(this.withQuery('/guardians', params));
  }

  async getAuditLogs(params?: { page?: number; limit?: number; accion?: string; entidad?: string }) {
    return this.request(this.withQuery('/audit', params));
  }

  async getPlantillas() {
    return this.request('/certificates/plantillas');
  }

  async generarCertificado(estudianteId: string, plantillaId: string, datos?: Record<string, unknown>) {
    return this.request('/certificates/generar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estudianteId, plantillaId, datos })
    });
  }

  async getEnlaces() {
    return this.request('/utilities/enlaces');
  }

  async exportCourse(courseId: string) {
    return this.request(`/export/curso/${courseId}`, { isBlob: true });
  }

  async previewImport(file: File) {
    const formData = new FormData();
    formData.append('archivo', file);
    return this.request('/import/preview', {
      method: 'POST',
      body: formData
    });
  }

  async executeImport(uploadToken: string, duplicateAction: 'skip' | 'update' = 'skip') {
    return this.request('/import/ejecutar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uploadToken, duplicateAction })
    });
  }

  async getPlantillaImport() {
    return this.request('/import/plantilla', { isBlob: true });
  }
}

export const api = new ApiService();
