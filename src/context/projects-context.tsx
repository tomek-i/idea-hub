'use client';

import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import type {
  Project,
  ProjectAudioLink,
  ProjectSongVersion,
  ProjectSongVersionAudio,
  ProjectStatus,
  Todo,
} from '@/lib/types';
import type { StorageProvider } from './storage-provider';

export type ProjectActions = {
  addProject: (
    newProject: Omit<
      Project,
      | 'id'
      | 'todos'
      | 'githubUrl'
      | 'publishedUrl'
      | 'status'
      | 'archiveNotes'
      | 'images'
      | 'audioLinks'
      | 'songVersions'
    >
  ) => void;
  updateProject: (updatedProject: Project) => void;
  deleteProject: (projectId: string) => void;
  updateProjectStatus: (
    projectId: string,
    status: ProjectStatus,
    archiveNotes?: string | null
  ) => void;
  addTodo: (projectId: string, todoText: string) => void;
  updateTodo: (projectId: string, updatedTodo: Todo) => void;
  deleteTodo: (projectId: string, todoId: string) => void;
  setAllProjects: (newProjects: Project[]) => void;
  purgeAllProjects: () => void;
  uploadProjectImage: (projectId: string, formData: FormData) => Promise<void>;
  updateProjectImageCaption: (imageId: string, caption: string) => Promise<void>;
  deleteProjectImage: (imageId: string) => Promise<void>;
  addProjectAudioLink: (
    projectId: string,
    data: { url: string; label?: string | null }
  ) => Promise<ProjectAudioLink>;
  updateProjectAudioLink: (
    audioLinkId: string,
    data: { url?: string; label?: string | null }
  ) => Promise<void>;
  deleteProjectAudioLink: (audioLinkId: string) => Promise<void>;
  addProjectSongVersion: (
    projectId: string,
    data: {
      versionLabel: string;
      aiPrompt: string;
      generatedLyrics?: string | null;
      beatDescription?: string | null;
      beatUrl?: string | null;
    }
  ) => Promise<ProjectSongVersion>;
  updateProjectSongVersion: (
    songVersionId: string,
    data: {
      versionLabel?: string;
      aiPrompt?: string;
      generatedLyrics?: string | null;
      beatDescription?: string | null;
      beatUrl?: string | null;
    }
  ) => Promise<void>;
  deleteProjectSongVersion: (songVersionId: string) => Promise<void>;
  addProjectSongVersionAudio: (
    songVersionId: string,
    data: { url: string; label?: string | null; assetType?: 'version' | 'stem' | 'reference' }
  ) => Promise<ProjectSongVersionAudio>;
  deleteProjectSongVersionAudio: (songVersionAudioId: string) => Promise<void>;
};

type ProjectsContextType = {
  projects: Project[];
  isLoaded: boolean;
} & ProjectActions;

const ProjectsContext = createContext<ProjectsContextType | undefined>(undefined);

interface ProjectsProviderProps {
  children: ReactNode;
  storageProvider: StorageProvider;
}

export function ProjectsProvider({ children, storageProvider }: ProjectsProviderProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load projects on mount
  useEffect(() => {
    const loadProjects = async () => {
      try {
        const loadedProjects = await storageProvider.getAllProjects();
        setProjects(loadedProjects);
      } catch (error) {
        console.error('Failed to load projects', error);
        setProjects([]);
      } finally {
        setIsLoaded(true);
      }
    };
    loadProjects();
  }, [storageProvider]);

  const addProject = useCallback(
    async (
      newProject: Omit<
        Project,
        | 'id'
        | 'todos'
        | 'githubUrl'
        | 'publishedUrl'
        | 'status'
        | 'archiveNotes'
        | 'images'
        | 'audioLinks'
        | 'songVersions'
      >
    ) => {
      try {
        const created = await storageProvider.addProject(newProject);
        setProjects((prev) => [...prev, created]);
      } catch (error) {
        console.error('Failed to add project', error);
        throw error;
      }
    },
    [storageProvider]
  );

  const updateProject = useCallback(
    async (updatedProject: Project) => {
      try {
        const updated = await storageProvider.updateProject(updatedProject);
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      } catch (error) {
        console.error('Failed to update project', error);
        throw error;
      }
    },
    [storageProvider]
  );

  const deleteProject = useCallback(
    async (projectId: string) => {
      try {
        await storageProvider.deleteProject(projectId);
        setProjects((prev) => prev.filter((p) => p.id !== projectId));
      } catch (error) {
        console.error('Failed to delete project', error);
        throw error;
      }
    },
    [storageProvider]
  );

  const updateProjectStatus = useCallback(
    async (projectId: string, status: ProjectStatus, archiveNotes?: string | null) => {
      try {
        const updated = await storageProvider.updateProjectStatus(projectId, status, archiveNotes);
        setProjects((prev) => prev.map((p) => (p.id === projectId ? updated : p)));
      } catch (error) {
        console.error('Failed to update project status', error);
        throw error;
      }
    },
    [storageProvider]
  );

  const addTodo = useCallback(
    async (projectId: string, todoText: string) => {
      try {
        const newTodo = await storageProvider.addTodo(projectId, todoText);
        setProjects((prev) =>
          prev.map((p) => (p.id === projectId ? { ...p, todos: [...p.todos, newTodo] } : p))
        );
      } catch (error) {
        console.error('Failed to add todo', error);
        throw error;
      }
    },
    [storageProvider]
  );

  const updateTodo = useCallback(
    async (projectId: string, updatedTodo: Todo) => {
      try {
        const updated = await storageProvider.updateTodo(projectId, updatedTodo);
        setProjects((prev) =>
          prev.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  todos: p.todos.map((t) => (t.id === updated.id ? updated : t)),
                }
              : p
          )
        );
      } catch (error) {
        console.error('Failed to update todo', error);
        throw error;
      }
    },
    [storageProvider]
  );

  const deleteTodo = useCallback(
    async (projectId: string, todoId: string) => {
      try {
        await storageProvider.deleteTodo(projectId, todoId);
        setProjects((prev) =>
          prev.map((p) =>
            p.id === projectId ? { ...p, todos: p.todos.filter((t) => t.id !== todoId) } : p
          )
        );
      } catch (error) {
        console.error('Failed to delete todo', error);
        throw error;
      }
    },
    [storageProvider]
  );

  const setAllProjects = useCallback(
    async (newProjects: Project[]) => {
      try {
        // Purge all existing projects first
        await storageProvider.purgeAllProjects();
        // Then import the new projects
        await storageProvider.importProjects(newProjects);
        // Reload projects from storage
        const loadedProjects = await storageProvider.getAllProjects();
        setProjects(loadedProjects);
      } catch (error) {
        console.error('Failed to import projects', error);
        throw error;
      }
    },
    [storageProvider]
  );

  const purgeAllProjects = useCallback(async () => {
    try {
      await storageProvider.purgeAllProjects();
      setProjects([]);
    } catch (error) {
      console.error('Failed to purge projects', error);
      throw error;
    }
  }, [storageProvider]);

  const uploadProjectImage = useCallback(
    async (projectId: string, formData: FormData) => {
      try {
        await storageProvider.uploadProjectImage(projectId, formData);
        // Refresh the project to get updated images
        const updated = await storageProvider.getProject(projectId);
        setProjects((prev) => prev.map((p) => (p.id === projectId ? updated : p)));
      } catch (error) {
        console.error('Failed to upload project image', error);
        throw error;
      }
    },
    [storageProvider]
  );

  const updateProjectImageCaption = useCallback(
    async (imageId: string, caption: string) => {
      try {
        await storageProvider.updateProjectImageCaption(imageId, caption);
        // We would need to refresh all projects or find which project contains this image
        // For now, let's reload all projects
        const loadedProjects = await storageProvider.getAllProjects();
        setProjects(loadedProjects);
      } catch (error) {
        console.error('Failed to update image caption', error);
        throw error;
      }
    },
    [storageProvider]
  );

  const deleteProjectImage = useCallback(
    async (imageId: string) => {
      try {
        await storageProvider.deleteProjectImage(imageId);
        // Similar to caption update, reload all projects
        const loadedProjects = await storageProvider.getAllProjects();
        setProjects(loadedProjects);
      } catch (error) {
        console.error('Failed to delete project image', error);
        throw error;
      }
    },
    [storageProvider]
  );

  const addProjectAudioLink = useCallback(
    async (projectId: string, data: { url: string; label?: string | null }) => {
      const newAudioLink = await storageProvider.addProjectAudioLink(projectId, data);
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, audioLinks: [newAudioLink, ...p.audioLinks] } : p
        )
      );
      return newAudioLink;
    },
    [storageProvider]
  );

  const updateProjectAudioLink = useCallback(
    async (audioLinkId: string, data: { url?: string; label?: string | null }) => {
      await storageProvider.updateProjectAudioLink(audioLinkId, data);
      const loadedProjects = await storageProvider.getAllProjects();
      setProjects(loadedProjects);
    },
    [storageProvider]
  );

  const deleteProjectAudioLink = useCallback(
    async (audioLinkId: string) => {
      await storageProvider.deleteProjectAudioLink(audioLinkId);
      const loadedProjects = await storageProvider.getAllProjects();
      setProjects(loadedProjects);
    },
    [storageProvider]
  );

  const addProjectSongVersion = useCallback(
    async (
      projectId: string,
      data: {
        versionLabel: string;
        aiPrompt: string;
        generatedLyrics?: string | null;
        beatDescription?: string | null;
        beatUrl?: string | null;
      }
    ) => {
      const newSongVersion = await storageProvider.addProjectSongVersion(projectId, data);
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, songVersions: [newSongVersion, ...p.songVersions] } : p
        )
      );
      return newSongVersion;
    },
    [storageProvider]
  );

  const updateProjectSongVersion = useCallback(
    async (
      songVersionId: string,
      data: {
        versionLabel?: string;
        aiPrompt?: string;
        generatedLyrics?: string | null;
        beatDescription?: string | null;
        beatUrl?: string | null;
      }
    ) => {
      await storageProvider.updateProjectSongVersion(songVersionId, data);
      const loadedProjects = await storageProvider.getAllProjects();
      setProjects(loadedProjects);
    },
    [storageProvider]
  );

  const deleteProjectSongVersion = useCallback(
    async (songVersionId: string) => {
      await storageProvider.deleteProjectSongVersion(songVersionId);
      const loadedProjects = await storageProvider.getAllProjects();
      setProjects(loadedProjects);
    },
    [storageProvider]
  );

  const addProjectSongVersionAudio = useCallback(
    async (
      songVersionId: string,
      data: { url: string; label?: string | null; assetType?: 'version' | 'stem' | 'reference' }
    ) => {
      const newSongVersionAudio = await storageProvider.addProjectSongVersionAudio(
        songVersionId,
        data
      );
      const loadedProjects = await storageProvider.getAllProjects();
      setProjects(loadedProjects);
      return newSongVersionAudio;
    },
    [storageProvider]
  );

  const deleteProjectSongVersionAudio = useCallback(
    async (songVersionAudioId: string) => {
      await storageProvider.deleteProjectSongVersionAudio(songVersionAudioId);
      const loadedProjects = await storageProvider.getAllProjects();
      setProjects(loadedProjects);
    },
    [storageProvider]
  );

  const value = {
    projects,
    isLoaded,
    addProject,
    updateProject,
    deleteProject,
    updateProjectStatus,
    addTodo,
    updateTodo,
    deleteTodo,
    setAllProjects,
    purgeAllProjects,
    uploadProjectImage,
    updateProjectImageCaption,
    deleteProjectImage,
    addProjectAudioLink,
    updateProjectAudioLink,
    deleteProjectAudioLink,
    addProjectSongVersion,
    updateProjectSongVersion,
    deleteProjectSongVersion,
    addProjectSongVersionAudio,
    deleteProjectSongVersionAudio,
  };

  return <ProjectsContext.Provider value={value}>{children}</ProjectsContext.Provider>;
}

export function useProjectsStore() {
  const context = useContext(ProjectsContext);
  if (context === undefined) {
    throw new Error('useProjectsStore must be used within a ProjectsProvider');
  }
  return context;
}
