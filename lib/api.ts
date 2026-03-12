import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import { z } from 'zod';
import { ErrorSchema } from '@/lib/contracts';

class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    const baseURL = typeof window === 'undefined' 
      ? process.env.APP_URL || 'http://localhost:3000'
      : '';

    this.client = axios.create({
      baseURL,
      withCredentials: true,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        // Add any auth headers if needed
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.data) {
          try {
            const errorData = ErrorSchema.parse(error.response.data);
            throw new ApiError(
              errorData.error.code,
              errorData.error.message,
              errorData.error.details
            );
          } catch (parseError) {
            if (parseError instanceof ApiError) {
              throw parseError;
            }
            // If parsing fails, throw generic error
            throw new ApiError(
              'UNKNOWN_ERROR',
              error.message || 'An unknown error occurred',
              error.response?.data
            );
          }
        }
        throw new ApiError(
          'NETWORK_ERROR',
          error.message || 'Network error occurred'
        );
      }
    );
  }

  async request<TRequest, TResponse>(
    config: AxiosRequestConfig & {
      requestSchema?: z.ZodType<TRequest>;
      responseSchema: z.ZodType<TResponse>;
    }
  ): Promise<TResponse> {
    // Validate request data if schema provided
    if (config.requestSchema && config.data) {
      try {
        config.data = config.requestSchema.parse(config.data);
      } catch (error) {
        if (error instanceof z.ZodError) {
          throw new ApiError(
            'VALIDATION_ERROR',
            'Request validation failed',
            error.errors
          );
        }
        throw error;
      }
    }

    // Make request
    const response = await this.client.request(config);

    // Validate response
    try {
      return config.responseSchema.parse(response.data);
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw new ApiError(
          'RESPONSE_VALIDATION_ERROR',
          'Response validation failed',
          error.errors
        );
      }
      throw error;
    }
  }

  async get<TResponse>(
    url: string,
    config?: AxiosRequestConfig & {
      responseSchema: z.ZodType<TResponse>;
    }
  ): Promise<TResponse> {
    return this.request({
      ...config,
      method: 'GET',
      url,
      responseSchema: config!.responseSchema,
    });
  }

  async post<TRequest, TResponse>(
    url: string,
    data?: TRequest,
    config?: AxiosRequestConfig & {
      requestSchema?: z.ZodType<TRequest>;
      responseSchema: z.ZodType<TResponse>;
    }
  ): Promise<TResponse> {
    return this.request({
      ...config,
      method: 'POST',
      url,
      data,
      requestSchema: config?.requestSchema,
      responseSchema: config!.responseSchema,
    });
  }

  async patch<TRequest, TResponse>(
    url: string,
    data?: TRequest,
    config?: AxiosRequestConfig & {
      requestSchema?: z.ZodType<TRequest>;
      responseSchema: z.ZodType<TResponse>;
    }
  ): Promise<TResponse> {
    return this.request({
      ...config,
      method: 'PATCH',
      url,
      data,
      requestSchema: config?.requestSchema,
      responseSchema: config!.responseSchema,
    });
  }

  async delete<TResponse>(
    url: string,
    config?: AxiosRequestConfig & {
      responseSchema: z.ZodType<TResponse>;
    }
  ): Promise<TResponse> {
    return this.request({
      ...config,
      method: 'DELETE',
      url,
      responseSchema: config!.responseSchema,
    });
  }
}

// Export singleton instance
export const apiClient = new ApiClient();

// Export types
export { ApiError };

// Helper function for typed API calls
export async function apiFetch<TRequest, TResponse>(
  config: AxiosRequestConfig & {
    requestSchema?: z.ZodType<TRequest>;
    responseSchema: z.ZodType<TResponse>;
  }
): Promise<TResponse> {
  return apiClient.request(config);
}