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
