import { APIResponse, QueryOptions, FilterOptions, PaginationData } from '@/lib/types';
import { createClient } from '@/lib/supabase/server';
import { AppError } from '@/lib/types';

export abstract class BaseService<T> {
  protected abstract collection: string;
  
  /**
   * Find all documents with optional filters
   */
  async findAll(
    filters: FilterOptions = {},
    options: QueryOptions = {}
  ): Promise<APIResponse<T[]>> {
    try {
      const supabase = await createClient();
      
      let query = supabase.from(this.collection).select('*');
      
      // Apply filters
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (key === 'search' && typeof value === 'string') {
            query = query.ilike('name', `%${value}%`);
          } else {
            query = query.eq(key, value);
          }
        }
      });
      
      // Apply sorting
      if (options.sort) {
        Object.entries(options.sort).forEach(([field, order]) => {
          query = query.order(field, { ascending: order === 1 });
        });
      }
      
      // Apply pagination
      const limit = options.limit || 50;
      const offset = options.offset || 0;
      query = query.range(offset, offset + limit - 1);
      
      const { data, error, count } = await query;
      
      if (error) throw error;
      
      const pagination: PaginationData = {
        total: count || 0,
        limit,
        offset,
        page: Math.floor(offset / limit) + 1,
        totalPages: Math.ceil((count || 0) / limit),
        hasMore: offset + (data?.length || 0) < (count || 0),
      };
      
      return {
        success: true,
        data: data as T[],
        pagination,
      };
    } catch (error) {
      console.error(`Error in ${this.collection}.findAll:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'An error occurred',
      };
    }
  }
  
  /**
   * Find one document by ID
   */
  async findById(id: string): Promise<APIResponse<T>> {
    try {
      const supabase = await createClient();
      
      const { data, error } = await supabase
        .from(this.collection)
        .select('*')
        .eq('id', id)
        .single();
      
      if (error) {
        if (error.code === 'PGRST116') {
          throw new AppError('Resource not found', 'NOT_FOUND', 404);
        }
        throw error;
      }
      
      return {
        success: true,
        data: data as T,
      };
    } catch (error) {
      console.error(`Error in ${this.collection}.findById:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'An error occurred',
      };
    }
  }
  
  /**
   * Create a new document
   */
  async create(data: Partial<T>): Promise<APIResponse<T>> {
    try {
      const supabase = await createClient();
      
      const { data: created, error } = await supabase
        .from(this.collection)
        .insert(data)
        .select()
        .single();
      
      if (error) throw error;
      
      return {
        success: true,
        data: created as T,
      };
    } catch (error) {
      console.error(`Error in ${this.collection}.create:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'An error occurred',
      };
    }
  }
  
  /**
   * Update a document by ID
   */
  async update(id: string, data: Partial<T>): Promise<APIResponse<T>> {
    try {
      const supabase = await createClient();
      
      const { data: updated, error } = await supabase
        .from(this.collection)
        .update(data)
        .eq('id', id)
        .select()
        .single();
      
      if (error) {
        if (error.code === 'PGRST116') {
          throw new AppError('Resource not found', 'NOT_FOUND', 404);
        }
        throw error;
      }
      
      return {
        success: true,
        data: updated as T,
      };
    } catch (error) {
      console.error(`Error in ${this.collection}.update:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'An error occurred',
      };
    }
  }
  
  /**
   * Delete a document by ID
   */
  async delete(id: string): Promise<APIResponse<void>> {
    try {
      const supabase = await createClient();
      
      const { error } = await supabase
        .from(this.collection)
        .delete()
        .eq('id', id);
      
      if (error) {
        if (error.code === 'PGRST116') {
          throw new AppError('Resource not found', 'NOT_FOUND', 404);
        }
        throw error;
      }
      
      return {
        success: true,
        message: 'Successfully deleted',
      };
    } catch (error) {
      console.error(`Error in ${this.collection}.delete:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'An error occurred',
      };
    }
  }
  
  /**
   * Check if a document exists
   */
  async exists(id: string): Promise<boolean> {
    try {
      const supabase = await createClient();
      
      const { count } = await supabase
        .from(this.collection)
        .select('id', { count: 'exact', head: true })
        .eq('id', id);
      
      return (count || 0) > 0;
    } catch (error) {
      console.error(`Error in ${this.collection}.exists:`, error);
      return false;
    }
  }
  
  /**
   * Count documents with optional filters
   */
  async count(filters: FilterOptions = {}): Promise<number> {
    try {
      const supabase = await createClient();
      
      let query = supabase.from(this.collection).select('id', { count: 'exact', head: true });
      
      // Apply filters
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          query = query.eq(key, value);
        }
      });
      
      const { count } = await query;
      
      return count || 0;
    } catch (error) {
      console.error(`Error in ${this.collection}.count:`, error);
      return 0;
    }
  }
}