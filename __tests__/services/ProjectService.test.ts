import { ProjectService } from '@/lib/services/ProjectService';
import { createClient } from '@/lib/supabase/server';
import { ConflictError, NotFoundError, AuthorizationError } from '@/lib/types';

// Mock dependencies
jest.mock('@/lib/supabase/server');

interface MockSupabaseClient {
  from: jest.Mock;
  select: jest.Mock;
  eq: jest.Mock;
  single: jest.Mock;
  insert: jest.Mock;
  update: jest.Mock;
  delete: jest.Mock;
}

describe('ProjectService', () => {
  let projectService: ProjectService;
  let mockSupabase: MockSupabaseClient;

  beforeEach(() => {
    projectService = new ProjectService();
    mockSupabase = {
      from: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn(),
      insert: jest.fn().mockReturnThis(),
      update: jest.fn().mockReturnThis(),
      delete: jest.fn().mockReturnThis(),
    };
    (createClient as jest.Mock).mockResolvedValue(mockSupabase);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createProject', () => {
    it('should create a new project successfully', async () => {
      const projectData = {
        name: 'Test Project',
        description: 'Test Description',
      };
      const userId = 'user123';

      mockSupabase.single.mockResolvedValueOnce({ data: null, error: null }); // slug check
      mockSupabase.single.mockResolvedValueOnce({
        data: { id: 'project123', ...projectData, slug: 'test-project' },
        error: null,
      }); // insert

      const result = await projectService.createProject(projectData, userId);

      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('id', 'project123');
      expect(result.data).toHaveProperty('slug', 'test-project');
    });

    it('should handle slug conflicts', async () => {
      const projectData = {
        name: 'Test Project',
        slug: 'existing-slug',
      };
      const userId = 'user123';

      mockSupabase.single.mockResolvedValueOnce({
        data: { id: 'existing-project' },
        error: null,
      });

      await expect(projectService.createProject(projectData, userId)).rejects.toThrow(ConflictError);
    });
  });

  describe('findBySlug', () => {
    it('should find a project by slug', async () => {
      const mockProject = {
        id: 'project123',
        name: 'Test Project',
        slug: 'test-project',
      };

      mockSupabase.single.mockResolvedValueOnce({
        data: mockProject,
        error: null,
      });

      const result = await projectService.findBySlug('test-project');

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockProject);
      expect(mockSupabase.eq).toHaveBeenCalledWith('slug', 'test-project');
    });

    it('should return not found for non-existent project', async () => {
      mockSupabase.single.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST116' },
      });

      const result = await projectService.findBySlug('non-existent');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });
  });

  describe('addMember', () => {
    it('should add a member to the project', async () => {
      const projectId = 'project123';
      const userId = 'user456';
      const role = 'developer';

      const mockProject = {
        id: projectId,
        members: [],
      };

      mockSupabase.single.mockResolvedValueOnce({
        data: mockProject,
        error: null,
      }); // findById

      mockSupabase.single.mockResolvedValueOnce({
        data: { ...mockProject, members: [{ userId, role }] },
        error: null,
      }); // update

      const result = await projectService.addMember(projectId, userId, role, 'owner123');

      expect(result.success).toBe(true);
      expect(result.data?.members).toHaveLength(1);
      expect(result.data?.members[0]).toMatchObject({ userId, role });
    });

    it('should prevent duplicate members', async () => {
      const projectId = 'project123';
      const userId = 'user456';

      const mockProject = {
        id: projectId,
        members: [{ userId, role: 'developer' }],
      };

      mockSupabase.single.mockResolvedValueOnce({
        data: mockProject,
        error: null,
      });

      await expect(
        projectService.addMember(projectId, userId, 'translator', 'owner123')
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('getProjectStats', () => {
    it('should return project statistics', async () => {
      const projectId = 'project123';

      mockSupabase.select.mockResolvedValueOnce({ count: 100 }); // translations
      mockSupabase.select.mockResolvedValueOnce({ count: 50 }); // keys
      mockSupabase.select.mockResolvedValueOnce({ count: 5 }); // members
      mockSupabase.select.mockResolvedValueOnce({ count: 10 }); // languages

      const result = await projectService.getProjectStats(projectId);

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({
        translationCount: 100,
        keyCount: 50,
        memberCount: 5,
        languageCount: 10,
        completionRate: expect.any(Number),
      });
    });
  });
});