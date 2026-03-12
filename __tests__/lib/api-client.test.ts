import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import axios, { AxiosError } from 'axios'

// Create a mock axios instance
const mockRequest = vi.fn()
const mockInterceptorRequest = vi.fn()
const mockInterceptorResponse = vi.fn()

const mockAxiosInstance = {
  request: mockRequest,
  interceptors: {
    request: {
      use: mockInterceptorRequest,
    },
    response: {
      use: mockInterceptorResponse,
    },
  },
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}

// Mock axios module
vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => mockAxiosInstance),
    isAxiosError: (error: unknown): error is AxiosError => {
      return error?.isAxiosError === true
    },
  },
  AxiosError: class AxiosError extends Error {
    isAxiosError = true
    response?: unknown
    config?: unknown
    code?: string
    request?: unknown
    constructor(message: string, code?: string, config?: unknown, request?: unknown, response?: unknown) {
      super(message)
      this.code = code
      this.config = config
      this.request = request
      this.response = response
    }
  },
}))

// Import after mocking
import { apiClient } from '@/lib/api-client'

describe('APIClient', () => {
  let requestInterceptor: ((config: unknown) => unknown) | undefined
  let responseInterceptor: ((response: unknown) => unknown) | undefined
  let responseErrorInterceptor: ((error: unknown) => Promise<never>) | undefined
  let windowLocationSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    // Clear all mocks
    vi.clearAllMocks()
    
    // Capture interceptors
    mockInterceptorRequest.mockImplementation((onFulfilled, onRejected) => {
      requestInterceptor = onFulfilled
      return 0
    })
    
    mockInterceptorResponse.mockImplementation((onFulfilled, onRejected) => {
      responseInterceptor = onFulfilled
      responseErrorInterceptor = onRejected
      return 0
    })
    
    // Mock window.location
    windowLocationSpy = vi.spyOn(window, 'location', 'get').mockReturnValue({
      href: 'http://localhost:3000',
      assign: vi.fn(),
      replace: vi.fn(),
    } as Location)

    // Mock document.cookie
    Object.defineProperty(document, 'cookie', {
      writable: true,
      value: '',
      configurable: true,
    })
    
    // Re-import to trigger constructor
    vi.resetModules()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Constructor and Setup', () => {
    it('should create axios instance with correct defaults', () => {
      const apiClientModule = require('@/lib/api-client')
      expect(axios.create).toHaveBeenCalledWith({
        baseURL: 'http://localhost:3000',
        timeout: 30000,
        headers: {
          'Content-Type': 'application/json',
        },
      })
    })

    it('should set up request interceptor', () => {
      const apiClientModule = require('@/lib/api-client')
      expect(mockInterceptorRequest).toHaveBeenCalled()
    })

    it('should set up response interceptor', () => {
      const apiClientModule = require('@/lib/api-client')
      expect(mockInterceptorResponse).toHaveBeenCalled()
    })
  })

  describe('CSRF Token Handling', () => {
    it('should add CSRF token to request headers when available', () => {
      document.cookie = 'csrf-token=test-csrf-token'
      
      const config = {
        headers: {},
      }
      
      const modifiedConfig = requestInterceptor(config)
      
      expect(modifiedConfig.headers['X-CSRF-Token']).toBe('test-csrf-token')
    })

    it('should handle encoded CSRF token', () => {
      document.cookie = 'csrf-token=' + encodeURIComponent('special!@#$%token')
      
      const config = {
        headers: {},
      }
      
      const modifiedConfig = requestInterceptor(config)
      
      expect(modifiedConfig.headers['X-CSRF-Token']).toBe('special!@#$%token')
    })

    it('should not add CSRF token when not available', () => {
      document.cookie = ''
      
      const config = {
        headers: {},
      }
      
      const modifiedConfig = requestInterceptor(config)
      
      expect(modifiedConfig.headers['X-CSRF-Token']).toBeUndefined()
    })

    it('should handle multiple cookies correctly', () => {
      document.cookie = 'other-cookie=value; csrf-token=my-token; another=test'
      
      const config = {
        headers: {},
      }
      
      const modifiedConfig = requestInterceptor(config)
      
      expect(modifiedConfig.headers['X-CSRF-Token']).toBe('my-token')
    })
  })

  describe('Error Handling', () => {
    it('should redirect to login on 401 error', async () => {
      const error = {
        response: {
          status: 401,
        },
      }
      
      const mockAssign = vi.fn()
      Object.defineProperty(window, 'location', {
        value: {
          href: '/login',
        },
        writable: true,
      })
      
      await expect(responseErrorInterceptor(error)).rejects.toEqual(error)
      expect(window.location.href).toBe('/login')
    })

    it('should handle rate limiting (429)', async () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      
      const error = {
        response: {
          status: 429,
          headers: {
            'retry-after': '60',
          },
        },
      }
      
      await expect(responseErrorInterceptor(error)).rejects.toEqual(error)
      expect(consoleSpy).toHaveBeenCalledWith('Rate limited. Retry after 60 seconds')
      
      consoleSpy.mockRestore()
    })

    it('should pass through successful responses', () => {
      const response = {
        data: { success: true },
        status: 200,
      }
      
      const result = responseInterceptor(response)
      
      expect(result).toEqual(response)
    })

    it('should handle request interceptor errors', async () => {
      const errorInterceptor = mockInterceptorRequest.mock.calls[0][1]
      const error = new Error('Request failed')
      
      await expect(errorInterceptor(error)).rejects.toEqual(error)
    })
  })

  describe('HTTP Methods', () => {
    beforeEach(() => {
      mockRequest.mockResolvedValue({ data: { result: 'success' } })
    })

    it('should make GET request', async () => {
      const result = await apiClient.get('/api/test')
      
      expect(mockRequest).toHaveBeenCalledWith({
        method: 'GET',
        url: '/api/test',
      })
      expect(result).toEqual({ result: 'success' })
    })

    it('should make POST request with data', async () => {
      const data = { name: 'test' }
      const result = await apiClient.post('/api/test', data)
      
      expect(mockRequest).toHaveBeenCalledWith({
        method: 'POST',
        url: '/api/test',
        data,
      })
      expect(result).toEqual({ result: 'success' })
    })

    it('should make PUT request with data', async () => {
      const data = { name: 'updated' }
      const result = await apiClient.put('/api/test', data)
      
      expect(mockRequest).toHaveBeenCalledWith({
        method: 'PUT',
        url: '/api/test',
        data,
      })
      expect(result).toEqual({ result: 'success' })
    })

    it('should make PATCH request with data', async () => {
      const data = { field: 'value' }
      const result = await apiClient.patch('/api/test', data)
      
      expect(mockRequest).toHaveBeenCalledWith({
        method: 'PATCH',
        url: '/api/test',
        data,
      })
      expect(result).toEqual({ result: 'success' })
    })

    it('should make DELETE request', async () => {
      const result = await apiClient.delete('/api/test')
      
      expect(mockRequest).toHaveBeenCalledWith({
        method: 'DELETE',
        url: '/api/test',
      })
      expect(result).toEqual({ result: 'success' })
    })

    it('should pass additional config to requests', async () => {
      const config = {
        headers: { 'Custom-Header': 'value' },
        params: { query: 'test' },
      }
      
      await apiClient.get('/api/test', config)
      
      expect(mockRequest).toHaveBeenCalledWith({
        ...config,
        method: 'GET',
        url: '/api/test',
      })
    })
  })

  describe('File Upload', () => {
    it('should upload file with FormData', async () => {
      const file = new File(['content'], 'test.txt', { type: 'text/plain' })
      mockRequest.mockResolvedValue({ data: { uploaded: true } })
      
      const result = await apiClient.uploadFile('/api/upload', file)
      
      expect(mockRequest).toHaveBeenCalledWith({
        method: 'POST',
        url: '/api/upload',
        data: expect.any(FormData),
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: undefined,
      })
      expect(result).toEqual({ uploaded: true })
    })

    it('should handle upload progress callback', async () => {
      const file = new File(['content'], 'test.txt', { type: 'text/plain' })
      const progressCallback = vi.fn()
      mockRequest.mockResolvedValue({ data: { uploaded: true } })
      
      await apiClient.uploadFile('/api/upload', file, progressCallback)
      
      expect(mockRequest).toHaveBeenCalledWith({
        method: 'POST',
        url: '/api/upload',
        data: expect.any(FormData),
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: progressCallback,
      })
    })

    it('should append file to FormData correctly', async () => {
      const file = new File(['test content'], 'document.pdf', { type: 'application/pdf' })
      mockRequest.mockResolvedValue({ data: { success: true } })
      
      await apiClient.uploadFile('/api/upload', file)
      
      const callArgs = mockRequest.mock.calls[0][0]
      const formData = callArgs.data
      
      expect(formData).toBeInstanceOf(FormData)
      expect(formData.get('file')).toEqual(file)
    })
  })

  describe('Error Scenarios', () => {
    it('should handle network errors', async () => {
      const networkError = new Error('Network Error')
      mockRequest.mockRejectedValue(networkError)
      
      await expect(apiClient.get('/api/test')).rejects.toThrow('Network Error')
    })

    it('should handle timeout errors', async () => {
      const timeoutError = new Error('timeout of 30000ms exceeded')
      mockRequest.mockRejectedValue(timeoutError)
      
      await expect(apiClient.get('/api/test')).rejects.toThrow('timeout')
    })

    it('should handle server errors (5xx)', async () => {
      const serverError = {
        response: {
          status: 500,
          data: { error: 'Internal Server Error' },
        },
      }
      mockRequest.mockRejectedValue(serverError)
      
      await expect(apiClient.get('/api/test')).rejects.toEqual(serverError)
    })

    it('should handle validation errors (400)', async () => {
      const validationError = {
        response: {
          status: 400,
          data: { errors: ['Invalid input'] },
        },
      }
      mockRequest.mockRejectedValue(validationError)
      
      await expect(apiClient.post('/api/test', {})).rejects.toEqual(validationError)
    })
  })

  describe('Type Safety', () => {
    it('should return typed responses', async () => {
      interface User {
        id: string
        name: string
      }
      
      const mockUser: User = { id: '1', name: 'Test User' }
      mockRequest.mockResolvedValue({ data: mockUser })
      
      const result = await apiClient.get<User>('/api/user')
      
      expect(result).toEqual(mockUser)
      expect(result.id).toBe('1')
      expect(result.name).toBe('Test User')
    })

    it('should handle array responses', async () => {
      interface Item {
        id: number
        title: string
      }
      
      const mockItems: Item[] = [
        { id: 1, title: 'Item 1' },
        { id: 2, title: 'Item 2' },
      ]
      mockRequest.mockResolvedValue({ data: mockItems })
      
      const result = await apiClient.get<Item[]>('/api/items')
      
      expect(result).toEqual(mockItems)
      expect(result).toHaveLength(2)
    })
  })
})