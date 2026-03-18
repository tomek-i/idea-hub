'use client';

import type {
  Project,
  ProjectAudioLink,
  ProjectSongVersion,
  ProjectSongVersionAudio,
  ProjectStatus,
  Todo,
} from '@/lib/types';
import type { StorageProvider } from './storage-provider';

const STORE_KEY = 'project-hub-projects';

export class LocalStorageProvider implements StorageProvider {
  private getStoredProjects(): Project[] {
    try {
      const stored = localStorage.getItem(STORE_KEY);
      const parsed = stored ? (JSON.parse(stored) as Project[]) : [];
      return parsed.map((project) => ({
        ...project,
        group: project.group ?? 'General',
        ideaType: project.ideaType ?? 'project',
        lyrics: project.lyrics ?? null,
        aiPrompt: project.aiPrompt ?? null,
        soundDescription: project.soundDescription ?? null,
        songScratchpad: project.songScratchpad ?? null,
        publishedUrl: project.publishedUrl ?? null,
        images: project.images ?? [],
        audioLinks: project.audioLinks ?? [],
        songVersions: (project.songVersions ?? []).map((songVersion) => ({
          ...songVersion,
          audioFiles: songVersion.audioFiles ?? [],
        })),
      }));
    } catch (error) {
      console.error('Failed to load projects from localStorage', error);
      return [];
    }
  }

  private saveProjects(projects: Project[]): void {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(projects));
    } catch (error) {
      console.error('Failed to save projects to localStorage', error);
    }
  }

  async getAllProjects(): Promise<Project[]> {
    return this.getStoredProjects();
  }

  async addProject(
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
  ): Promise<Project> {
    const projects = this.getStoredProjects();
    const project: Project = {
      ...newProject,
      id: new Date().toISOString(),
      todos: [],
      githubUrl: null,
      publishedUrl: null,
      status: 'draft',
      archiveNotes: null,
      images: [],
      audioLinks: [],
      songVersions: [],
    };
    projects.push(project);
    this.saveProjects(projects);
    return project;
  }

  async updateProject(updatedProject: Project): Promise<Project> {
    const projects = this.getStoredProjects();
    const updated = projects.map((p) => (p.id === updatedProject.id ? updatedProject : p));
    this.saveProjects(updated);
    return updatedProject;
  }

  async deleteProject(projectId: string): Promise<void> {
    const projects = this.getStoredProjects();
    const filtered = projects.filter((p) => p.id !== projectId);
    this.saveProjects(filtered);
  }

  async updateProjectStatus(
    projectId: string,
    status: ProjectStatus,
    archiveNotes?: string | null
  ): Promise<Project> {
    const projects = this.getStoredProjects();
    const project = projects.find((p) => p.id === projectId);
    if (!project) {
      throw new Error(`Project with id ${projectId} not found`);
    }
    const updated = {
      ...project,
      status,
      archiveNotes:
        status === 'archived' && archiveNotes !== undefined ? archiveNotes : project.archiveNotes,
    };
    const updatedProjects = projects.map((p) => (p.id === projectId ? updated : p));
    this.saveProjects(updatedProjects);
    return updated;
  }

  async addTodo(projectId: string, todoText: string): Promise<Todo> {
    const projects = this.getStoredProjects();
    const project = projects.find((p) => p.id === projectId);
    if (!project) {
      throw new Error(`Project with id ${projectId} not found`);
    }
    const newTodo: Todo = {
      id: new Date().toISOString(),
      text: todoText,
      completed: false,
    };
    project.todos.push(newTodo);
    this.saveProjects(projects);
    return newTodo;
  }

  async updateTodo(projectId: string, updatedTodo: Todo): Promise<Todo> {
    const projects = this.getStoredProjects();
    const project = projects.find((p) => p.id === projectId);
    if (!project) {
      throw new Error(`Project with id ${projectId} not found`);
    }
    project.todos = project.todos.map((t) => (t.id === updatedTodo.id ? updatedTodo : t));
    this.saveProjects(projects);
    return updatedTodo;
  }

  async deleteTodo(projectId: string, todoId: string): Promise<void> {
    const projects = this.getStoredProjects();
    const project = projects.find((p) => p.id === projectId);
    if (!project) {
      throw new Error(`Project with id ${projectId} not found`);
    }
    project.todos = project.todos.filter((t) => t.id !== todoId);
    this.saveProjects(projects);
  }

  async purgeAllProjects(): Promise<void> {
    this.saveProjects([]);
  }

  async importProjects(projects: Project[]): Promise<void> {
    this.saveProjects(projects);
  }

  async getProject(projectId: string): Promise<Project> {
    const project = this.getStoredProjects().find((p) => p.id === projectId);
    if (!project) {
      throw new Error(`Project with id ${projectId} not found`);
    }
    return project;
  }

  async uploadProjectImage(_projectId: string, _formData: FormData): Promise<void> {
    throw new Error('Image upload is not supported by LocalStorageProvider');
  }

  async updateProjectImageCaption(_imageId: string, _caption: string): Promise<void> {
    throw new Error('Image captions are not supported by LocalStorageProvider');
  }

  async deleteProjectImage(_imageId: string): Promise<void> {
    throw new Error('Image deletion is not supported by LocalStorageProvider');
  }

  async addProjectAudioLink(
    projectId: string,
    data: { url: string; label?: string | null }
  ): Promise<ProjectAudioLink> {
    const projects = this.getStoredProjects();
    const project = projects.find((p) => p.id === projectId);
    if (!project) {
      throw new Error(`Project with id ${projectId} not found`);
    }

    const audioLink: ProjectAudioLink = {
      id: new Date().toISOString(),
      projectId,
      url: data.url,
      label: data.label ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    project.audioLinks = [audioLink, ...project.audioLinks];
    this.saveProjects(projects);
    return audioLink;
  }

  async updateProjectAudioLink(
    audioLinkId: string,
    data: { url?: string; label?: string | null }
  ): Promise<void> {
    const projects = this.getStoredProjects();
    for (const project of projects) {
      const current = project.audioLinks.find((audioLink) => audioLink.id === audioLinkId);
      if (!current) {
        continue;
      }
      current.url = data.url ?? current.url;
      current.label = data.label !== undefined ? data.label : current.label;
      current.updatedAt = new Date();
      this.saveProjects(projects);
      return;
    }

    throw new Error(`Audio link with id ${audioLinkId} not found`);
  }

  async deleteProjectAudioLink(audioLinkId: string): Promise<void> {
    const projects = this.getStoredProjects();
    let deleted = false;
    for (const project of projects) {
      const before = project.audioLinks.length;
      project.audioLinks = project.audioLinks.filter((audioLink) => audioLink.id !== audioLinkId);
      if (project.audioLinks.length !== before) {
        deleted = true;
      }
    }

    if (!deleted) {
      throw new Error(`Audio link with id ${audioLinkId} not found`);
    }
    this.saveProjects(projects);
  }

  async addProjectSongVersion(
    projectId: string,
    data: {
      versionLabel: string;
      aiPrompt: string;
      generatedLyrics?: string | null;
      beatDescription?: string | null;
      beatUrl?: string | null;
    }
  ): Promise<ProjectSongVersion> {
    const projects = this.getStoredProjects();
    const project = projects.find((p) => p.id === projectId);
    if (!project) {
      throw new Error(`Project with id ${projectId} not found`);
    }

    const songVersion: ProjectSongVersion = {
      id: new Date().toISOString(),
      projectId,
      versionLabel: data.versionLabel,
      aiPrompt: data.aiPrompt,
      generatedLyrics: data.generatedLyrics ?? null,
      beatDescription: data.beatDescription ?? null,
      beatUrl: data.beatUrl ?? null,
      audioFiles: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    project.songVersions = [songVersion, ...project.songVersions];
    this.saveProjects(projects);
    return songVersion;
  }

  async updateProjectSongVersion(
    songVersionId: string,
    data: {
      versionLabel?: string;
      aiPrompt?: string;
      generatedLyrics?: string | null;
      beatDescription?: string | null;
      beatUrl?: string | null;
    }
  ): Promise<void> {
    const projects = this.getStoredProjects();
    for (const project of projects) {
      const current = project.songVersions.find((songVersion) => songVersion.id === songVersionId);
      if (!current) {
        continue;
      }

      current.versionLabel = data.versionLabel ?? current.versionLabel;
      current.aiPrompt = data.aiPrompt ?? current.aiPrompt;
      current.generatedLyrics =
        data.generatedLyrics !== undefined ? data.generatedLyrics : current.generatedLyrics;
      current.beatDescription =
        data.beatDescription !== undefined ? data.beatDescription : current.beatDescription;
      current.beatUrl = data.beatUrl !== undefined ? data.beatUrl : current.beatUrl;
      current.updatedAt = new Date();

      this.saveProjects(projects);
      return;
    }

    throw new Error(`Song version with id ${songVersionId} not found`);
  }

  async deleteProjectSongVersion(songVersionId: string): Promise<void> {
    const projects = this.getStoredProjects();
    let deleted = false;
    for (const project of projects) {
      const before = project.songVersions.length;
      project.songVersions = project.songVersions.filter(
        (songVersion) => songVersion.id !== songVersionId
      );
      if (project.songVersions.length !== before) {
        deleted = true;
      }
    }

    if (!deleted) {
      throw new Error(`Song version with id ${songVersionId} not found`);
    }
    this.saveProjects(projects);
  }

  async addProjectSongVersionAudio(
    songVersionId: string,
    data: { url: string; label?: string | null; assetType?: 'version' | 'stem' | 'reference' }
  ): Promise<ProjectSongVersionAudio> {
    const projects = this.getStoredProjects();
    for (const project of projects) {
      const songVersion = project.songVersions.find((version) => version.id === songVersionId);
      if (!songVersion) {
        continue;
      }

      const songVersionAudio: ProjectSongVersionAudio = {
        id: new Date().toISOString(),
        songVersionId,
        url: data.url,
        label: data.label ?? null,
        assetType: data.assetType ?? 'version',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      songVersion.audioFiles = [songVersionAudio, ...(songVersion.audioFiles ?? [])];
      this.saveProjects(projects);
      return songVersionAudio;
    }

    throw new Error(`Song version with id ${songVersionId} not found`);
  }

  async deleteProjectSongVersionAudio(songVersionAudioId: string): Promise<void> {
    const projects = this.getStoredProjects();
    let deleted = false;
    for (const project of projects) {
      for (const songVersion of project.songVersions) {
        const before = songVersion.audioFiles.length;
        songVersion.audioFiles = songVersion.audioFiles.filter(
          (audioFile) => audioFile.id !== songVersionAudioId
        );
        if (songVersion.audioFiles.length !== before) {
          deleted = true;
        }
      }
    }

    if (!deleted) {
      throw new Error(`Song version audio with id ${songVersionAudioId} not found`);
    }
    this.saveProjects(projects);
  }
}
