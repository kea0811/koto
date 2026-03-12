'use client';

import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Search, Folder } from 'lucide-react';

interface Project {
  id: string;
  name: string;
}

interface ProjectSelectorProps {
  projects: Project[];
  selectedProject: string;
  onProjectChange: (projectId: string) => void;
}

export default function ProjectSelector({ 
  projects, 
  selectedProject, 
  onProjectChange 
}: ProjectSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredProjects = projects.filter(project =>
    project.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedProjectName = projects.find(p => p.id === selectedProject)?.name;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 px-4 py-2.5 min-w-[240px] border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-left hover:border-indigo-500 dark:hover:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all group"
      >
        <div className="p-1.5 bg-indigo-100 dark:bg-indigo-900/30 rounded-md">
          <Folder className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
        </div>
        
        <div className="flex-1">
          {selectedProjectName ? (
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                {selectedProjectName}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Active project
              </p>
            </div>
          ) : (
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Select a project
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-500">
                Choose from {projects.length} projects
              </p>
            </div>
          )}
        </div>
        
        <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg overflow-hidden">
          {projects.length > 5 && (
            <div className="p-2 border-b border-gray-200 dark:border-gray-700">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search projects..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  autoFocus
                />
              </div>
            </div>
          )}

          <div className="max-h-60 overflow-y-auto">
            {filteredProjects.length === 0 ? (
              <div className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 text-center">
                No projects found
              </div>
            ) : (
              filteredProjects.map((project) => (
                <button
                  key={project.id}
                  onClick={() => {
                    onProjectChange(project.id);
                    setIsOpen(false);
                    setSearchTerm('');
                  }}
                  className={`w-full px-4 py-2.5 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center justify-between group ${
                    selectedProject === project.id ? 'bg-indigo-50 dark:bg-indigo-900/20' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-1 rounded ${
                      selectedProject === project.id 
                        ? 'bg-indigo-100 dark:bg-indigo-900/30' 
                        : 'bg-gray-100 dark:bg-gray-700'
                    }`}>
                      <Folder className={`w-3.5 h-3.5 ${
                        selectedProject === project.id
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-gray-500 dark:text-gray-400'
                      }`} />
                    </div>
                    <span className={`text-sm ${
                      selectedProject === project.id
                        ? 'font-medium text-indigo-900 dark:text-indigo-300'
                        : 'text-gray-700 dark:text-gray-300'
                    }`}>
                      {project.name}
                    </span>
                  </div>
                  
                  {selectedProject === project.id && (
                    <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  )}
                </button>
              ))
            )}
          </div>

          {!selectedProject && filteredProjects.length > 0 && (
            <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Select a project to view its version history
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}