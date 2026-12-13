const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

let csrfToken = null;

async function request(endpoint, options = {}) {
  const method = (options.method || 'GET').toUpperCase();

  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  };

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    if (!csrfToken) {
      await initializeCsrf();
    }

    headers['X-CSRF-Token'] = csrfToken;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      data?.error?.message || 'Something went wrong.'
    );
    error.status = response.status;
    error.code = data?.error?.code;
    throw error;
  }

  return data;
}

export async function initializeCsrf() {
  const response = await fetch(`${API_BASE_URL}/auth/csrf`, {
    method: 'GET',
    credentials: 'include',
  });

  const data = await response.json();

  if (!response.ok || !data.csrfToken) {
    throw new Error('Unable to initialize security token.');
  }

  csrfToken = data.csrfToken;
  return csrfToken;
}

export async function registerUser(userData) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData),
  });
}

export async function loginUser(credentials) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

export async function getCurrentUser() {
  return request('/users/me');
}

export async function updateProfile(profileData) {
  return request('/users/me', {
    method: 'PATCH',
    body: JSON.stringify(profileData),
  });
}

export async function changePassword(passwordData) {
  return request('/users/me/password', {
    method: 'PATCH',
    body: JSON.stringify(passwordData),
  });
}



export async function logoutUser() {
  try {
    return await request('/auth/logout', {
      method: 'POST',
    });
  } finally {
    csrfToken = null;
  }
}

export async function getDashboardStats() {
  return request('/applications/stats');
}
export async function getApplications(params = {}) {
  const filteredParams = Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== '' && value !== null && value !== undefined
    )
  );

  const query = new URLSearchParams(filteredParams);
  const suffix = query.toString() ? `?${query.toString()}` : '';

  return request(`/applications${suffix}`);
}
export async function getApplication(id) {
  return request(`/applications/${id}`);
}

export async function createApplication(applicationData) {
  return request('/applications', {
    method: 'POST',
    body: JSON.stringify(applicationData),
  });
}

export async function updateApplication(id, applicationData) {
  return request(`/applications/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(applicationData),
  });
}

export async function deleteApplication(id) {
  return request(`/applications/${id}`, {
    method: 'DELETE',
  });
}
