import { GET } from '@/app/api/translations/stats/route';
import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth';

// Mock the dependencies
jest.mock('@/lib/middleware/auth');
jest.mock('@/lib/mongodb', () => ({
  connectToDatabase: jest.fn(),
}));
jest.mock('@/models/Language', () => ({
  default: {
    countDocuments: jest.fn(),
  },
}));

describe('GET /api/translations/stats', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return 401 if user is not authenticated', async () => {
    const mockRequest = new NextRequest('http://localhost:3000/api/translations/stats');
    const mockResponse = {
      json: jest.fn().mockReturnValue({
        json: jest.fn(),
        status: 401,
      }),
    };
    
    (requireAuth as jest.Mock).mockResolvedValue(mockResponse);
    
    const response = await GET(mockRequest);
    
    expect(requireAuth).toHaveBeenCalledWith(mockRequest);
    expect(response).toBe(mockResponse);
  });

  it('should return stats if user is authenticated', async () => {
    const mockRequest = new NextRequest('http://localhost:3000/api/translations/stats');
    const mockSession = { user: { id: 'user123', email: 'test@example.com' } };
    
    (requireAuth as jest.Mock).mockResolvedValue(mockSession);
    
    const Language = require('@/models/Language').default;
    Language.countDocuments.mockResolvedValueOnce(10); // totalLanguages
    Language.countDocuments.mockResolvedValueOnce(8);  // enabledLanguages
    
    const response = await GET(mockRequest);
    const data = await response.json();
    
    expect(requireAuth).toHaveBeenCalledWith(mockRequest);
    expect(data.success).toBe(true);
    expect(data.data).toHaveProperty('totalLanguages', 10);
    expect(data.data).toHaveProperty('enabledLanguages', 8);
    expect(data.data).toHaveProperty('totalKeys');
    expect(data.data).toHaveProperty('recentActivity');
  });

  it('should handle database errors gracefully', async () => {
    const mockRequest = new NextRequest('http://localhost:3000/api/translations/stats');
    const mockSession = { user: { id: 'user123', email: 'test@example.com' } };
    
    (requireAuth as jest.Mock).mockResolvedValue(mockSession);
    
    const Language = require('@/models/Language').default;
    Language.countDocuments.mockRejectedValue(new Error('Database connection failed'));
    
    const response = await GET(mockRequest);
    const data = await response.json();
    
    expect(data.success).toBe(false);
    expect(data.error).toBe('Failed to fetch translation statistics');
    expect(response.status).toBe(500);
  });
});