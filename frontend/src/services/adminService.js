import api from './api';

export const adminService = {
  async getDashboard() {
    const { data } = await api.get('/admin/dashboard');
    return data;
  },
  async getReportRecords() {
    const { data } = await api.get('/admin/reports/records');
    return data;
  },
  async listUsers() {
    const { data } = await api.get('/admin/users');
    return data;
  },
  async inviteUser(payload) {
    try {
      const { data } = await api.post('/admin/users/invitations', payload);
      return data;
    } catch (err) {
      if (err?.response?.status === 404 || err?.response?.status === 405) {
        const { data } = await api.post('/admin/users', payload);
        return data;
      }
      throw err;
    }
  },
  async updateUser(id, payload) {
    const { data } = await api.patch('/admin/users', { id, ...payload });
    return data;
  },
  async deleteUser(id) {
    const { data } = await api.delete(`/admin/users?id=${encodeURIComponent(id)}`);
    return data;
  },
  async updateUserAccess(id, payload) {
    try {
      const { data } = await api.patch(`/admin/users/${id}/access`, payload);
      return data;
    } catch (err) {
      if (err?.response?.status === 404 || err?.response?.status === 405) {
        const { data } = await api.patch('/admin/users', { id, ...payload });
        return data;
      }
      throw err;
    }
  },
  async listAuditLogs() {
    const { data } = await api.get('/admin/audit-logs');
    return data;
  },
  async deleteAuditLog(id) {
    const { data } = await api.delete(`/admin/audit-logs?id=${encodeURIComponent(id)}`);
    return data;
  },
  async deleteAuditLogs(ids) {
    const { data } = await api.delete('/admin/audit-logs', { data: { ids } });
    return data;
  },
  async getStorageUsage() {
    const { data } = await api.get('/admin/audit-logs?view=storage');
    return data;
  },
  async cleanupStorage(target, extra = {}) {
    const { data } = await api.post('/admin/audit-logs', { action: 'CLEANUP_STORAGE', target, ...extra });
    return data;
  },
  async listDonations() {
    const { data } = await api.get('/admin/donations');
    return data;
  },
  async createDonation(payload) {
    const { data } = await api.post('/admin/donations', payload);
    return data;
  },
  async updateDonation(id, payload) {
    const { data } = await api.patch('/admin/donations', { id, ...payload });
    return data;
  },
  async deleteDonation(id) {
    const { data } = await api.delete(`/admin/donations?id=${encodeURIComponent(id)}`);
    return data;
  },
  async deleteDonations(ids) {
    const { data } = await api.delete('/admin/donations', { data: { ids } });
    return data;
  },
  async listVolunteers() {
    const { data } = await api.get('/admin/volunteers');
    return data;
  },
  async updateVolunteerStatus(id, status) {
    const { data } = await api.patch(`/admin/volunteers/${id}/status`, { status });
    return data;
  },
  async deleteVolunteer(id) {
    return api.delete(`/admin/volunteers/${id}`);
  },
  async createProgramme(payload) {
    const { data } = await api.post('/admin/programmes', payload);
    return data;
  },
  async deleteProgramme(id) {
    return api.delete(`/admin/programmes/${id}`);
  },
  async createCampaign(payload) {
    const { data } = await api.post('/admin/campaigns', payload);
    return data;
  },
  async deleteCampaign(id) {
    return api.delete(`/admin/campaigns/${id}`);
  }
};
