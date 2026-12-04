import api from './axios';

export const resumeApi = {
  getAll: () => api.get('/resumes').then((r) => r.data),
  getTrash: () => api.get('/resumes/trash').then((r) => r.data),
  getOne: (id) => api.get(`/resumes/${id}`).then((r) => r.data),
  getFull: (id) => api.get(`/resumes/${id}/full`).then((r) => r.data),
  create: (data) => api.post('/resumes', data).then((r) => r.data),
  update: (id, data) => api.put(`/resumes/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/resumes/${id}`).then((r) => r.data),
  restore: (id) => api.patch(`/resumes/${id}/restore`).then((r) => r.data),
  permanentDelete: (id) => api.delete(`/resumes/${id}/permanent`).then((r) => r.data),
  emptyTrash: () => api.delete('/resumes/trash/empty').then((r) => r.data),
  duplicate: (id, title) =>
    api.post(`/resumes/${id}/duplicate`, { title }).then((r) => r.data),
  exportPdf: (id, html) =>
    api
      .post(`/resumes/${id}/pdf`, { html }, { responseType: 'blob' })
      .then((r) => r.data),
};
