import api from './api';
import { supabaseDataService } from './supabaseDataService';

export const volunteerService = {
  async apply(payload) {
    try {
      const { data } = await api.post('/volunteers', payload);
      return data;
    } catch (err) {
      if (supabaseDataService.isEnabled()) {
        return supabaseDataService.submitVolunteer(payload);
      }
      throw err;
    }
  },
  async submitPartnership(payload) {
    try {
      const { data } = await api.post('/partnerships', payload);
      return data;
    } catch (err) {
      if (supabaseDataService.isEnabled()) {
        return supabaseDataService.submitPartnership(payload);
      }
      throw err;
    }
  },
  async submitContact(payload) {
    try {
      const { data } = await api.post('/contact', payload);
      return data;
    } catch (err) {
      if (supabaseDataService.isEnabled()) {
        return supabaseDataService.submitContact(payload);
      }
      throw err;
    }
  },
  async subscribeNewsletter(email) {
    try {
      const { data } = await api.post('/newsletter/subscribe', { email });
      return data;
    } catch (err) {
      if (supabaseDataService.isEnabled()) {
        return supabaseDataService.subscribeNewsletter(email);
      }
      throw err;
    }
  }
};
