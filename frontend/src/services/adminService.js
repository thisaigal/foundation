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
    const { data } = await api.post('/admin/users/invitations', payload);
    return data;
  },
  async updateUserAccess(id, payload) {
    const { data } = await api.patch(`/admin/users/${id}/access`, payload);
    return data;
  },
  async listAuditLogs() {
    const { data } = await api.get('/admin/audit-logs');
    return data;
  },
  async getInitialAdminBootstrapStatus() {
    const { data } = await api.get('/auth/bootstrap-admin/status');
    return data;
  },
  async inviteInitialAdmin(payload) {
    const { data } = await api.post('/auth/bootstrap-admin', payload);
    return data;
  },
  async listDonations() {
    const { data } = await api.get('/admin/donations');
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
