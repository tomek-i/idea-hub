'use client';

import {
  addProjectAudioLinkAction,
  addProjectSongVersionAction,
  addProjectSongVersionAudioAction,
  addProjectAction,
  addTodoAction,
  deleteProjectAudioLinkAction,
  deleteProjectSongVersionAction,
  deleteProjectSongVersionAudioAction,
  deleteProjectAction,
  deleteTodoAction,
  getAllProjectsAction,
  importProjectsAction,
  purgeAllProjectsAction,
  updateProjectAction,
  updateProjectStatusAction,
  updateTodoAction,
  uploadProjectImageAction,
  updateProjectAudioLinkAction,
  updateProjectSongVersionAction,
  updateProjectImageCaptionAction,
  deleteProjectImageAction,
} from '@/app/actions/project-actions';
import type {
  Project,
  ProjectAudioLink,
  ProjectSongVersion,
  ProjectSongVersionAudio,
  ProjectStatus,
  Todo,
} from '@/lib/types';
import type { StorageProvider } from './storage-provider';

export class SqliteStorageProvider implements StorageProvider {
  async getAllProjects(): Promise<Project[]> {
    return getAllProjectsAction();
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
    return addProjectAction(newProject);
  }

  async updateProject(updatedProject: Project): Promise<Project> {
    return updateProjectAction(updatedProject);
  }

  async deleteProject(projectId: string): Promise<void> {
    return deleteProjectAction(projectId);
  }

  async updateProjectStatus(
    projectId: string,
    status: ProjectStatus,
    archiveNotes?: string | null
  ): Promise<Project> {
    return updateProjectStatusAction(projectId, status, archiveNotes);
  }

  async addTodo(projectId: string, todoText: string): Promise<Todo> {
    return addTodoAction(projectId, todoText);
  }

  async updateTodo(projectId: string, updatedTodo: Todo): Promise<Todo> {
    return updateTodoAction(projectId, updatedTodo);
  }

  async deleteTodo(projectId: string, todoId: string): Promise<void> {
    return deleteTodoAction(projectId, todoId);
  }

  async purgeAllProjects(): Promise<void> {
    return purgeAllProjectsAction();
  }

  async importProjects(projects: Project[]): Promise<void> {
    return importProjectsAction(projects);
  }

  async getProject(projectId: string): Promise<Project> {
    // Get all projects and find the one we need
    const allProjects = await getAllProjectsAction();
    const project = allProjects.find((p) => p.id === projectId);
    if (!project) {
      throw new Error(`Project with id ${projectId} not found`);
    }
    return project;
  }

  async uploadProjectImage(projectId: string, formData: FormData): Promise<void> {
    await uploadProjectImageAction(projectId, formData);
  }

  async updateProjectImageCaption(imageId: string, caption: string): Promise<void> {
    await updateProjectImageCaptionAction(imageId, caption);
  }

  async deleteProjectImage(imageId: string): Promise<void> {
    await deleteProjectImageAction(imageId);
  }

  async addProjectAudioLink(
    projectId: string,
    data: { url: string; label?: string | null }
  ): Promise<ProjectAudioLink> {
    return addProjectAudioLinkAction(projectId, data);
  }

  async updateProjectAudioLink(
    audioLinkId: string,
    data: { url?: string; label?: string | null }
  ): Promise<void> {
    await updateProjectAudioLinkAction(audioLinkId, data);
  }

  async deleteProjectAudioLink(audioLinkId: string): Promise<void> {
    await deleteProjectAudioLinkAction(audioLinkId);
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
    return addProjectSongVersionAction(projectId, data);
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
    await updateProjectSongVersionAction(songVersionId, data);
  }

  async deleteProjectSongVersion(songVersionId: string): Promise<void> {
    await deleteProjectSongVersionAction(songVersionId);
  }

  async addProjectSongVersionAudio(
    songVersionId: string,
    data: { url: string; label?: string | null; assetType?: 'version' | 'stem' | 'reference' }
  ): Promise<ProjectSongVersionAudio> {
    return addProjectSongVersionAudioAction(songVersionId, data);
  }

  async deleteProjectSongVersionAudio(songVersionAudioId: string): Promise<void> {
    await deleteProjectSongVersionAudioAction(songVersionAudioId);
  }
}
