/**
 * Server Component for Project List
 * Fetches initial project data on the server
 */

import { ProjectService } from '@/lib/services/project.service';
import { ProjectListClient } from './ProjectListClient';

export async function ProjectListServer() {
  try {
    // Fetch initial projects on the server
    const initialData = await ProjectService.getUserProjects({
      page: 1,
      limit: 20,
      status: 'active'
    });

    return (
      <ProjectListClient 
        initialData={initialData}
      />
    );
  } catch (error) {
    console.error('Failed to fetch projects:', error);
    
    // Fall back to client-side fetching
    return <ProjectListClient />;
  }
}