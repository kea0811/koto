import { BaseService } from './BaseService';
import { Language, APIResponse, FilterOptions, QueryOptions } from '@/lib/types';
import { createClient } from '@/lib/supabase/server';

export class LanguageService extends BaseService<Language> {
  protected collection = 'languages';
  
  /**
   * Get all enabled languages
   */
  async getEnabledLanguages(): Promise<APIResponse<Language[]>> {
    return this.findAll({ enabled: true }, { sort: { name: 1 } });
  }
  
  /**
   * Enable multiple languages
   */
  async enableLanguages(codes: string[]): Promise<APIResponse<void>> {
    try {
      const supabase = await createClient();
      
      const { error } = await supabase
        .from(this.collection)
        .update({ enabled: true })
        .in('code', codes);
      
      if (error) throw error;
      
      return {
        success: true,
        message: 'Languages enabled successfully',
      };
    } catch (error) {
      console.error('Error enabling languages:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to enable languages',
      };
    }
  }
  
  /**
   * Disable multiple languages
   */
  async disableLanguages(codes: string[]): Promise<APIResponse<void>> {
    try {
      const supabase = await createClient();
      
      const { error } = await supabase
        .from(this.collection)
        .update({ enabled: false })
        .in('code', codes);
      
      if (error) throw error;
      
      return {
        success: true,
        message: 'Languages disabled successfully',
      };
    } catch (error) {
      console.error('Error disabling languages:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to disable languages',
      };
    }
  }
  
  /**
   * Get language by code
   */
  async getByCode(code: string): Promise<APIResponse<Language>> {
    try {
      const supabase = await createClient();
      
      const { data, error } = await supabase
        .from(this.collection)
        .select('*')
        .eq('code', code)
        .single();
      
      if (error) throw error;
      
      return {
        success: true,
        data: data as Language,
      };
    } catch (error) {
      console.error('Error getting language by code:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Language not found',
      };
    }
  }
  
  /**
   * Search languages by name or code
   */
  async searchLanguages(query: string): Promise<APIResponse<Language[]>> {
    try {
      const supabase = await createClient();
      
      const { data, error } = await supabase
        .from(this.collection)
        .select('*')
        .or(`name.ilike.%${query}%,native_name.ilike.%${query}%,code.ilike.%${query}%`)
        .order('name');
      
      if (error) throw error;
      
      return {
        success: true,
        data: data as Language[],
      };
    } catch (error) {
      console.error('Error searching languages:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Search failed',
      };
    }
  }
  
  /**
   * Bulk create languages (for seeding)
   */
  async bulkCreate(languages: Partial<Language>[]): Promise<APIResponse<Language[]>> {
    try {
      const supabase = await createClient();
      
      const { data, error } = await supabase
        .from(this.collection)
        .insert(languages)
        .select();
      
      if (error) throw error;
      
      return {
        success: true,
        data: data as Language[],
      };
    } catch (error) {
      console.error('Error bulk creating languages:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Bulk create failed',
      };
    }
  }
  
  /**
   * Get popular languages
   */
  async getPopularLanguages(): Promise<APIResponse<Language[]>> {
    const popularCodes = ['en', 'es', 'fr', 'de', 'zh', 'ja', 'ko', 'pt', 'ru', 'ar'];
    
    try {
      const supabase = await createClient();
      
      const { data, error } = await supabase
        .from(this.collection)
        .select('*')
        .in('code', popularCodes)
        .order('name');
      
      if (error) throw error;
      
      return {
        success: true,
        data: data as Language[],
      };
    } catch (error) {
      console.error('Error getting popular languages:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get popular languages',
      };
    }
  }
  
  /**
   * Validate language codes
   */
  async validateCodes(codes: string[]): Promise<{ valid: string[]; invalid: string[] }> {
    try {
      const supabase = await createClient();
      
      const { data } = await supabase
        .from(this.collection)
        .select('code')
        .in('code', codes);
      
      const validCodes = new Set(data?.map(l => l.code) || []);
      const valid = codes.filter(code => validCodes.has(code));
      const invalid = codes.filter(code => !validCodes.has(code));
      
      return { valid, invalid };
    } catch (error) {
      console.error('Error validating language codes:', error);
      return { valid: [], invalid: codes };
    }
  }
}

// Export singleton instance
export const languageService = new LanguageService();