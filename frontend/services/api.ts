import type {
  AdminUser,
  Category,
  EcosystemIndicators,
  Installer,
  Solution,
} from '../types/index';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      typeof data?.error === 'string' ? data.error : 'Erro ao comunicar com o servidor.',
      response.status
    );
  }

  return data as T;
}

// Public endpoints
export async function fetchPublicSolutions(params?: {
  category?: string;
  type?: string;
  search?: string;
}): Promise<{ solutions: Solution[]; indicators: EcosystemIndicators }> {
  const query = new URLSearchParams();
  if (params?.category && params.category !== 'all') query.set('category', params.category);
  if (params?.type && params.type !== 'all') query.set('type', params.type);
  if (params?.search) query.set('search', params.search);
  const qs = query.toString();
  return request(`/api/solutions${qs ? `?${qs}` : ''}`);
}

export async function fetchPublicSolutionBySlug(slug: string): Promise<{ solution: Solution }> {
  return request(`/api/solutions/${encodeURIComponent(slug)}`);
}

export async function fetchPublicCategories(): Promise<{ categories: Category[] }> {
  return request('/api/categories');
}

// Auth endpoints
export async function fetchAuthStatus(): Promise<{ needsSetup: boolean }> {
  return request('/api/auth/status');
}

export async function setupInitialAdmin(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<{ token: string; admin: AdminUser }> {
  return request('/api/auth/setup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginAdmin(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; admin: AdminUser }> {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchCurrentAdmin(token: string): Promise<{ admin: AdminUser }> {
  return request('/api/auth/me', {}, token);
}

export async function changeAdminPassword(
  token: string,
  payload: { currentPassword: string; newPassword: string }
): Promise<{ message: string }> {
  return request(
    '/api/auth/change-password',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}

export async function fetchAdmins(token: string): Promise<{ admins: AdminUser[] }> {
  return request('/api/auth/admins', {}, token);
}

export async function createAdmin(
  token: string,
  payload: { name: string; email: string; password: string }
): Promise<{ admin: AdminUser }> {
  return request(
    '/api/auth/admins',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}

// Admin solutions CRUD
export async function fetchAdminSolutions(
  token: string
): Promise<{ solutions: Solution[]; indicators: EcosystemIndicators }> {
  return request('/api/admin/solutions', {}, token);
}

export async function createSolution(
  token: string,
  payload: Record<string, unknown>
): Promise<{ solution: Solution }> {
  return request(
    '/api/admin/solutions',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}

export async function updateSolution(
  token: string,
  id: number,
  payload: Record<string, unknown>
): Promise<{ solution: Solution }> {
  return request(
    `/api/admin/solutions/${id}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );
}

export async function updateSolutionAccessUrl(
  token: string,
  id: number,
  accessUrl: string
): Promise<{ solution: Solution }> {
  return request(
    `/api/admin/solutions/${id}/access-url`,
    { method: 'PATCH', body: JSON.stringify({ access_url: accessUrl }) },
    token
  );
}

export async function toggleSolutionPublish(
  token: string,
  id: number,
  isPublished: boolean
): Promise<{ id: number; is_published: boolean }> {
  return request(
    `/api/admin/solutions/${id}/publish`,
    { method: 'PATCH', body: JSON.stringify({ is_published: isPublished }) },
    token
  );
}

export async function deleteSolution(
  token: string,
  id: number
): Promise<{ deleted: boolean; id: number }> {
  return request(`/api/admin/solutions/${id}`, { method: 'DELETE' }, token);
}

// Admin categories CRUD
export async function fetchAdminCategories(token: string): Promise<{ categories: Category[] }> {
  return request('/api/admin/categories', {}, token);
}

export async function createCategory(
  token: string,
  payload: { name: string; description?: string; display_order?: number }
): Promise<{ category: Category }> {
  return request(
    '/api/admin/categories',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}

export async function updateCategory(
  token: string,
  id: number,
  payload: { name: string; description?: string; display_order?: number }
): Promise<{ category: Category }> {
  return request(
    `/api/admin/categories/${id}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );
}

export async function deleteCategory(
  token: string,
  id: number
): Promise<{ deleted: boolean; id: number }> {
  return request(`/api/admin/categories/${id}`, { method: 'DELETE' }, token);
}

// Installers & version history
export async function createInstallerRelease(
  token: string,
  solutionId: number,
  payload: {
    platform?: 'windows' | 'android';
    file_name: string;
    version: string;
    file_size: string;
    release_date: string;
    public_url: string;
    changelog: string;
    checksum_sha256?: string;
    is_latest?: boolean;
    update_solution_version?: boolean;
  }
): Promise<{ installer: Installer }> {
  return request(
    `/api/admin/solutions/${solutionId}/installers`,
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}

export async function uploadApkFile(
  token: string,
  solutionId: number,
  file: File,
  meta: {
    version: string;
    release_date: string;
    changelog?: string;
    is_latest?: boolean;
    update_solution_version?: boolean;
  }
): Promise<{ installer: Installer }> {
  const response = await fetch(`/api/admin/solutions/${solutionId}/apks/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/vnd.android.package-archive',
      'X-Apk-Filename': encodeURIComponent(file.name),
      'X-Apk-Version': encodeURIComponent(meta.version),
      'X-Apk-Release-Date': encodeURIComponent(meta.release_date),
      'X-Apk-Changelog': encodeURIComponent(meta.changelog || ''),
      'X-Apk-Is-Latest': meta.is_latest === false ? 'false' : 'true',
      'X-Apk-Update-Solution-Version': meta.update_solution_version ? 'true' : 'false',
    },
    body: file,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      typeof data?.error === 'string' ? data.error : 'Falha ao enviar o arquivo APK.',
      response.status
    );
  }

  return data as { installer: Installer };
}

export async function updateInstaller(
  token: string,
  installerId: number,
  payload: {
    platform?: 'windows' | 'android';
    file_name: string;
    version: string;
    file_size: string;
    release_date: string;
    public_url: string;
    changelog: string;
    checksum_sha256?: string;
    is_latest?: boolean;
  }
): Promise<{ installer: Installer }> {
  return request(
    `/api/admin/installers/${installerId}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );
}

export async function updateInstallerUrl(
  token: string,
  installerId: number,
  publicUrl: string
): Promise<{ installer: Installer }> {
  return request(
    `/api/admin/installers/${installerId}/url`,
    { method: 'PATCH', body: JSON.stringify({ public_url: publicUrl }) },
    token
  );
}

export async function deleteInstaller(
  token: string,
  installerId: number
): Promise<{ deleted: boolean; id: number }> {
  return request(`/api/admin/installers/${installerId}`, { method: 'DELETE' }, token);
}

export async function addVersionHistoryEntry(
  token: string,
  solutionId: number,
  payload: {
    version: string;
    release_notes: string;
    update_solution_version?: boolean;
  }
) {
  return request(
    `/api/admin/solutions/${solutionId}/versions`,
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}
