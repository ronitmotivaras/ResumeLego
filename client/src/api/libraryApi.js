import api from './axios';

export const profileApi = {
  get: () => api.get('/profile').then((r) => r.data),
  update: (data) => api.put('/profile', data).then((r) => r.data),
};

export const skillsApi = {
  getAll: () => api.get('/skills').then((r) => r.data),
  create: (data) => api.post('/skills', data).then((r) => r.data),
  update: (id, data) => api.put(`/skills/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/skills/${id}`).then((r) => r.data),
};

export const skillGroupsApi = {
  getAll: () => api.get('/skill-groups').then((r) => r.data),
  create: (data) => api.post('/skill-groups', data).then((r) => r.data),
  update: (id, data) => api.put(`/skill-groups/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/skill-groups/${id}`).then((r) => r.data),
};

export const projectsApi = {
  getAll: () => api.get('/projects').then((r) => r.data),
  create: (data) => api.post('/projects', data).then((r) => r.data),
  update: (id, data) => api.put(`/projects/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/projects/${id}`).then((r) => r.data),
};

export const experienceApi = {
  getAll: () => api.get('/experience').then((r) => r.data),
  create: (data) => api.post('/experience', data).then((r) => r.data),
  update: (id, data) => api.put(`/experience/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/experience/${id}`).then((r) => r.data),
};

export const educationApi = {
  getAll: () => api.get('/education').then((r) => r.data),
  create: (data) => api.post('/education', data).then((r) => r.data),
  update: (id, data) => api.put(`/education/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/education/${id}`).then((r) => r.data),
};

export const collectionsApi = {
  getAll: () => api.get('/collections').then((r) => r.data),
  getStarters: () => api.get('/collections/starters').then((r) => r.data),
  create: (data) => api.post('/collections', data).then((r) => r.data),
  rename: (id, name) => api.put(`/collections/${id}`, { name }).then((r) => r.data),
  remove: (id) => api.delete(`/collections/${id}`).then((r) => r.data),
  bulkRemove: (ids) => api.delete('/collections', { data: { ids } }).then((r) => r.data),
  getItems: (id) => api.get(`/collections/${id}/items`).then((r) => r.data),
  createItem: (id, data) => api.post(`/collections/${id}/items`, data).then((r) => r.data),
  updateItem: (id, itemId, data) =>
    api.put(`/collections/${id}/items/${itemId}`, data).then((r) => r.data),
  removeItem: (id, itemId) =>
    api.delete(`/collections/${id}/items/${itemId}`).then((r) => r.data),
};

export const summariesApi = {
  getAll: () => api.get('/summaries').then((r) => r.data),
  create: (data) => api.post('/summaries', data).then((r) => r.data),
  update: (id, data) => api.put(`/summaries/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/summaries/${id}`).then((r) => r.data),
};

export const libraryApi = {
  getSummary: () => api.get('/library/summary').then((r) => r.data),
  getItemUsage: (collectionKey, itemId) =>
    api.get(`/library/${collectionKey}/items/${itemId}/usage`).then((r) => r.data),
};
