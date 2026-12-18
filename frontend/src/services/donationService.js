import api from './api';
import { supabaseDataService } from './supabaseDataService';

export const donationService = {
  async createDonation(payload, { requireBackend = false } = {}) {
    try {
      const { data } = await api.post('/donations', payload);
      return data;
    } catch (err) {
      if (!requireBackend && supabaseDataService.isEnabled()) {
        return supabaseDataService.createDonation(payload);
      }
      throw err;
    }
  },
  async createPaymentOrder(donationId, checkoutToken = '') {
    const { data } = await api.post('/payments/create', { donationId, checkoutToken }, { timeout: 30000 });
    return data;
  },
  async verifyPayment(payload) {
    const { data } = await api.post('/payments/verify', payload, { timeout: 30000 });
    return data;
  },
  async getMyDonations(email) {
    try {
      const { data } = await api.get('/donations/my');
      return data;
    } catch (err) {
      if (supabaseDataService.isEnabled() && email) {
        return supabaseDataService.fetchMyDonations(email);
      }
      throw err;
    }
  }
};
