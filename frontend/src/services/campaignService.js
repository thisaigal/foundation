import api from './api';
import { supabaseDataService } from './supabaseDataService';
import { CAMPAIGNS } from '../data/platformData';

export const campaignService = {
  async getAll() {
    try {
      const { data } = await api.get('/campaigns');
      if (data?.length) return data;
    } catch {
      // Backend offline -> try Supabase directly
    }
    try {
      const sbData = await supabaseDataService.fetchCampaigns();
      if (sbData?.length) return sbData;
    } catch {
      // Fall back to static seed data
    }
    return CAMPAIGNS;
  },
  async getBySlug(slug) {
    const all = await this.getAll();
    return all.find((c) => c.slug === slug || String(c.id) === String(slug)) || null;
  }
};
