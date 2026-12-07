import api from './api';
import { supabaseDataService } from './supabaseDataService';
import { PROGRAMMES } from '../data/platformData';

export const programmeService = {
  async getAll() {
    try {
      const { data } = await api.get('/programmes');
      if (data?.length) return data;
    } catch {
      // Backend offline -> try Supabase directly
    }
    try {
      const sbData = await supabaseDataService.fetchProgrammes();
      if (sbData?.length) return sbData;
    } catch {
      // Fall back to static seed data
    }
    return PROGRAMMES;
  },
  async getBySlug(slug) {
    const all = await this.getAll();
    return all.find((p) => p.slug === slug || String(p.id) === String(slug)) || null;
  }
};
