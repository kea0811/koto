/**
 * Custom hook for project-related operations
 * Separates business logic from UI components
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ProjectService } from '@/lib/services/project.service';
import { cacheKeys } from '@/lib/cache/CacheService';
import { 
  ProjectFilterDTO, 
  CreateProjectDTO, 
  UpdateProjectDTO 
} from '@/lib/dto/project.dto';
import { toast } from 'sonner';

/**
 * Hook to fetch user projects with filters
 */
export function useProjects(filters?: Partial<ProjectFilterDTO>) {
  return useQuery({
    queryKey: cacheKeys.projects.list(filters || {}),
    queryFn: () => ProjectService.getUserProjects(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Hook to fetch a single project
 */
export function useProject(idOrSlug: string) {
  return useQuery({
    queryKey: cacheKeys.projects.detail(idOrSlug),
    queryFn: () => ProjectService.getProject(idOrSlug),
    enabled: !!idOrSlug,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

/**
 * Hook to fetch project statistics
 */
export function useProjectStats(projectId: string) {
  return useQuery({
    queryKey: cacheKeys.projects.stats(projectId),
    queryFn: () => ProjectService.getProjectStats(projectId),
    enabled: !!projectId,
    staleTime: 60 * 1000, // 1 minute
  });
}

/**
 * Hook to create a new project
 */
export function useCreateProject() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: CreateProjectDTO) => ProjectService.createProject(data),
    onSuccess: (data) => {
      // Invalidate and refetch projects list
      queryClient.invalidateQueries({ queryKey: cacheKeys.projects.lists() });
      toast.success(`Project "${data.name}" created successfully`);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create project');
    },
  });
}

/**
 * Hook to update a project
 */
export function useUpdateProject(projectId: string) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: UpdateProjectDTO) => 
      ProjectService.updateProject(projectId, data),
    onMutate: async (newData) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ 
        queryKey: cacheKeys.projects.detail(projectId) 
      });
      
      // Snapshot previous value
      const previousProject = queryClient.getQueryData(
        cacheKeys.projects.detail(projectId)
      );
      
      // Optimistically update
      queryClient.setQueryData(
        cacheKeys.projects.detail(projectId),
        (old: unknown) => ({ ...(old as Record<string, unknown>), ...newData })
      );
      
      return { previousProject };
    },
    onError: (err, newData, context) => {
      // Rollback on error
      if (context?.previousProject) {
        queryClient.setQueryData(
          cacheKeys.projects.detail(projectId),
          context.previousProject
        );
      }
      toast.error('Failed to update project');
    },
    onSuccess: (data) => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: cacheKeys.projects.lists() });
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.projects.detail(projectId) 
      });
      toast.success('Project updated successfully');
    },
  });
}

/**
 * Hook to delete a project
 */
export function useDeleteProject() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (projectId: string) => ProjectService.deleteProject(projectId),
    onSuccess: (_, projectId) => {
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: cacheKeys.projects.lists() });
      queryClient.removeQueries({ 
        queryKey: cacheKeys.projects.detail(projectId) 
      });
      toast.success('Project deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete project');
    },
  });
}

/**
 * Hook to add a member to a project
 */
export function useAddProjectMember(projectId: string) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ memberId, role }: { 
      memberId: string; 
      role: 'admin' | 'translator' | 'viewer' 
    }) => ProjectService.addMember(projectId, memberId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.projects.detail(projectId) 
      });
      toast.success('Member added successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to add member');
    },
  });
}

/**
 * Hook to remove a member from a project
 */
export function useRemoveProjectMember(projectId: string) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (memberId: string) => 
      ProjectService.removeMember(projectId, memberId),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.projects.detail(projectId) 
      });
      toast.success('Member removed successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to remove member');
    },
  });
}

/**
 * Hook to export project data
 */
export function useExportProject(projectId: string) {
  return useMutation({
    mutationFn: (format: 'json' | 'csv' | 'yaml') => 
      ProjectService.exportProject(projectId, format),
    onSuccess: (data, format) => {
      // Create download link
      const blob = new Blob([data], { 
        type: format === 'json' ? 'application/json' : 'text/plain' 
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `project-${projectId}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Export completed successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to export project');
    },
  });
}

/**
 * Hook to import translations
 */
export function useImportTranslations(projectId: string) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ data, format, options }: {
      data: string;
      format: 'json' | 'csv' | 'yaml';
      options?: { overwrite?: boolean; autoApprove?: boolean };
    }) => ProjectService.importTranslations(projectId, data, format, options),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.projects.stats(projectId) 
      });
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.translations.lists() 
      });
      toast.success(`Imported ${result.imported} translations successfully`);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to import translations');
    },
  });
}

/**
 * Hook to check project access
 */
export function useProjectAccess(
  projectId: string,
  requiredRole?: 'owner' | 'admin' | 'translator' | 'viewer'
) {
  return useQuery({
    queryKey: ['project-access', projectId, requiredRole],
    queryFn: () => ProjectService.checkAccess(projectId, requiredRole),
    enabled: !!projectId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Hook to prefetch project data
 */
export function usePrefetchProject() {
  const queryClient = useQueryClient();
  
  return (idOrSlug: string) => {
    queryClient.prefetchQuery({
      queryKey: cacheKeys.projects.detail(idOrSlug),
      queryFn: () => ProjectService.getProject(idOrSlug),
      staleTime: 2 * 60 * 1000,
    });
  };
}

/**
 * Hook for optimistic updates when navigating between projects
 */
export function useOptimisticProjectUpdate() {
  const queryClient = useQueryClient();
  
  return (projectId: string, updates: Partial<Record<string, unknown>>) => {
    queryClient.setQueryData(
      cacheKeys.projects.detail(projectId),
      (old: unknown) => {
        const oldData = old as Record<string, unknown> | undefined;
        return {
          ...oldData,
          ...updates,
          stats: {
            ...(oldData?.stats as Record<string, unknown> | undefined),
            ...(updates.stats as Record<string, unknown> | undefined),
          },
        };
      }
    );
  };
}