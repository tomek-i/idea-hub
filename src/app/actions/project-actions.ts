'use server';

import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  addProject as dbAddProject,
  addProjectAudioLink as dbAddProjectAudioLink,
  addProjectImage as dbAddProjectImage,
  addProjectRelation as dbAddProjectRelation,
  addProjectSongVersion as dbAddProjectSongVersion,
  addProjectSongVersionAudio as dbAddProjectSongVersionAudio,
  addTodo as dbAddTodo,
  deleteProject as dbDeleteProject,
  deleteProjectAudioLink as dbDeleteProjectAudioLink,
  deleteProjectImage as dbDeleteProjectImage,
  deleteProjectSongVersion as dbDeleteProjectSongVersion,
  deleteProjectSongVersionAudio as dbDeleteProjectSongVersionAudio,
  deleteTodo as dbDeleteTodo,
  getProjectAudioLinks as dbGetProjectAudioLinks,
  getProjectImages as dbGetProjectImages,
  getProjectSongVersions as dbGetProjectSongVersions,
  getRelatedProjects as dbGetRelatedProjects,
  importProjects as dbImportProjects,
  purgeAllProjects as dbPurgeAllProjects,
  removeProjectRelation as dbRemoveProjectRelation,
  updateProject as dbUpdateProject,
  updateProjectAudioLink as dbUpdateProjectAudioLink,
  updateProjectImage as dbUpdateProjectImage,
  updateProjectSongVersion as dbUpdateProjectSongVersion,
  updateTodo as dbUpdateTodo,
  getAllProjects,
} from '@/context/projects-db';
import type {
  Project,
  ProjectAudioLink,
  ProjectImage,
  ProjectSongVersion,
  ProjectSongVersionAudio,
  ProjectStatus,
  Todo,
} from '@/lib/types';

type DbProject = Awaited<ReturnType<typeof getAllProjects>>[number];

function mapDbProject(p: DbProject): Project {
  return {
    id: p.id,
    name: p.name,
    group: p.group,
    ideaType: p.ideaType,
    description: p.description,
    notes: p.notes,
    lyrics: p.lyrics,
    aiPrompt: p.aiPrompt,
    soundDescription: p.soundDescription,
    songScratchpad: p.songScratchpad,
    githubUrl: p.githubUrl,
    publishedUrl: p.publishedUrl,
    status: p.status as ProjectStatus,
    archiveNotes: p.archiveNotes,
    private: p.private ?? false,
    audioLinks: p.audioLinks.map((audioLink) => ({
      id: audioLink.id,
      projectId: audioLink.projectId,
      url: audioLink.url,
      label: audioLink.label,
      createdAt: audioLink.createdAt,
      updatedAt: audioLink.updatedAt,
    })),
    songVersions: p.songVersions.map((songVersion) => ({
      id: songVersion.id,
      projectId: songVersion.projectId,
      versionLabel: songVersion.versionLabel,
      aiPrompt: songVersion.aiPrompt,
      generatedLyrics: songVersion.generatedLyrics,
      beatDescription: songVersion.beatDescription,
      beatUrl: songVersion.beatUrl,
      audioFiles: songVersion.audioFiles.map((audioFile) => ({
        id: audioFile.id,
        songVersionId: audioFile.songVersionId,
        url: audioFile.url,
        label: audioFile.label,
        assetType: audioFile.assetType,
        createdAt: audioFile.createdAt,
        updatedAt: audioFile.updatedAt,
      })),
      createdAt: songVersion.createdAt,
      updatedAt: songVersion.updatedAt,
    })),
    images: p.images.map((img) => ({
      id: img.id,
      projectId: img.projectId,
      url: img.url,
      caption: img.caption,
      alt: img.alt,
      width: img.width,
      height: img.height,
      fileSize: img.fileSize,
      mimeType: img.mimeType,
      createdAt: img.createdAt,
      updatedAt: img.updatedAt,
    })),
    todos: p.todos.map((t) => ({
      id: t.id,
      text: t.text,
      completed: t.completed,
    })),
  };
}

export async function getAllProjectsAction(): Promise<Project[]> {
  const dbProjects = await getAllProjects();
  return dbProjects.map(mapDbProject);
}

export async function addProjectAction(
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
  const dbProject = await dbAddProject({
    name: newProject.name,
    group: newProject.group,
    ideaType: newProject.ideaType,
    description: newProject.description,
    notes: newProject.notes,
    lyrics: newProject.lyrics,
    aiPrompt: newProject.aiPrompt,
    soundDescription: newProject.soundDescription,
    songScratchpad: newProject.songScratchpad,
    private: newProject.private,
  });
  return mapDbProject({
    ...dbProject,
    todos: [],
    images: [],
    audioLinks: [],
    songVersions: [],
  } as DbProject);
}

export async function updateProjectAction(updatedProject: Project): Promise<Project> {
  await dbUpdateProject(updatedProject.id, {
    name: updatedProject.name,
    group: updatedProject.group,
    ideaType: updatedProject.ideaType,
    description: updatedProject.description,
    notes: updatedProject.notes,
    lyrics: updatedProject.lyrics,
    aiPrompt: updatedProject.aiPrompt,
    soundDescription: updatedProject.soundDescription,
    songScratchpad: updatedProject.songScratchpad,
    status: updatedProject.status,
    githubUrl: updatedProject.githubUrl || undefined,
    publishedUrl: updatedProject.publishedUrl || undefined,
    archiveNotes: updatedProject.archiveNotes || undefined,
    private: updatedProject.private,
  });
  const dbProjectWithTodos = await getAllProjects();
  const fullProject = dbProjectWithTodos.find((p) => p.id === updatedProject.id);
  if (!fullProject) {
    throw new Error(`Project with id ${updatedProject.id} not found`);
  }
  return mapDbProject(fullProject);
}

export async function deleteProjectAction(projectId: string): Promise<void> {
  await dbDeleteProject(projectId);
}

export async function updateProjectStatusAction(
  projectId: string,
  status: ProjectStatus,
  archiveNotes?: string | null
): Promise<Project> {
  const updateData: { status: ProjectStatus; archiveNotes?: string | null } = { status };
  if (status === 'archived' && archiveNotes !== undefined) {
    updateData.archiveNotes = archiveNotes;
  }
  await dbUpdateProject(projectId, updateData);
  const dbProjectWithTodos = await getAllProjects();
  const fullProject = dbProjectWithTodos.find((p) => p.id === projectId);
  if (!fullProject) {
    throw new Error(`Project with id ${projectId} not found`);
  }
  return mapDbProject(fullProject);
}

export async function addTodoAction(projectId: string, todoText: string): Promise<Todo> {
  const dbTodo = await dbAddTodo(projectId, todoText);
  return {
    id: dbTodo.id,
    text: dbTodo.text,
    completed: dbTodo.completed,
  };
}

export async function updateTodoAction(_projectId: string, updatedTodo: Todo): Promise<Todo> {
  await dbUpdateTodo(updatedTodo.id, {
    text: updatedTodo.text,
    completed: updatedTodo.completed,
  });
  return updatedTodo;
}

export async function deleteTodoAction(_projectId: string, todoId: string): Promise<void> {
  await dbDeleteTodo(todoId);
}

export async function purgeAllProjectsAction(): Promise<void> {
  await dbPurgeAllProjects();
}

export async function importProjectsAction(projects: Project[]): Promise<void> {
  await dbImportProjects(projects);
}

export async function getRelatedProjectsAction(projectId: string): Promise<Project[]> {
  const dbProjects = await dbGetRelatedProjects(projectId);
  return dbProjects.map((project) => mapDbProject(project as DbProject));
}

export async function addProjectRelationAction(fromId: string, toId: string): Promise<void> {
  await dbAddProjectRelation(fromId, toId);
}

export async function removeProjectRelationAction(fromId: string, toId: string): Promise<void> {
  await dbRemoveProjectRelation(fromId, toId);
}

// Image management actions
export async function uploadProjectImageAction(
  projectId: string,
  formData: FormData
): Promise<ProjectImage> {
  const file = formData.get('file') as File;
  const caption = formData.get('caption') as string | null;
  const alt = formData.get('alt') as string | null;

  if (!file) {
    throw new Error('No file provided');
  }

  // Validate file type
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed.');
  }

  // Generate unique filename
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const timestamp = Date.now();
  const filename = `${projectId}-${timestamp}-${file.name}`;
  const filepath = `uploads/${filename}`;

  try {
    await writeFile(path.join(process.cwd(), 'public', filepath), buffer);
  } catch (_error) {
    throw new Error('Failed to save file');
  }

  // For now, we'll skip dimension extraction to avoid canvas dependency issues
  // In production, you might want to use a proper image processing library
  const width = null;
  const height = null;

  // Create database record
  const dbImage = await dbAddProjectImage(projectId, {
    url: `/${filepath}`,
    caption,
    alt,
    width,
    height,
    fileSize: file.size,
    mimeType: file.type,
  });

  return {
    id: dbImage.id,
    projectId: dbImage.projectId,
    url: dbImage.url,
    caption: dbImage.caption,
    alt: dbImage.alt,
    width: dbImage.width,
    height: dbImage.height,
    fileSize: dbImage.fileSize,
    mimeType: dbImage.mimeType,
    createdAt: dbImage.createdAt,
    updatedAt: dbImage.updatedAt,
  };
}

export async function updateProjectImageCaptionAction(
  imageId: string,
  caption: string
): Promise<void> {
  await dbUpdateProjectImage(imageId, { caption });
}

export async function deleteProjectImageAction(imageId: string): Promise<void> {
  try {
    // For now, we'll just delete from database
    // In production, you'd want to delete the file from storage too
    await dbDeleteProjectImage(imageId);
  } catch (_error) {
    throw new Error('Failed to delete image');
  }
}

export async function getProjectImagesAction(projectId: string): Promise<ProjectImage[]> {
  const dbImages = await dbGetProjectImages(projectId);
  return dbImages.map((img) => ({
    id: img.id,
    projectId: img.projectId,
    url: img.url,
    caption: img.caption,
    alt: img.alt,
    width: img.width,
    height: img.height,
    fileSize: img.fileSize,
    mimeType: img.mimeType,
    createdAt: img.createdAt,
    updatedAt: img.updatedAt,
  }));
}

export async function addProjectAudioLinkAction(
  projectId: string,
  data: { url: string; label?: string | null }
): Promise<ProjectAudioLink> {
  const dbAudioLink = await dbAddProjectAudioLink(projectId, data);
  return {
    id: dbAudioLink.id,
    projectId: dbAudioLink.projectId,
    url: dbAudioLink.url,
    label: dbAudioLink.label,
    createdAt: dbAudioLink.createdAt,
    updatedAt: dbAudioLink.updatedAt,
  };
}

export async function addProjectSongVersionAction(
  projectId: string,
  data: {
    versionLabel: string;
    aiPrompt: string;
    generatedLyrics?: string | null;
    beatDescription?: string | null;
    beatUrl?: string | null;
  }
): Promise<ProjectSongVersion> {
  const dbSongVersion = await dbAddProjectSongVersion(projectId, data);
  return {
    id: dbSongVersion.id,
    projectId: dbSongVersion.projectId,
    versionLabel: dbSongVersion.versionLabel,
    aiPrompt: dbSongVersion.aiPrompt,
    generatedLyrics: dbSongVersion.generatedLyrics,
    beatDescription: dbSongVersion.beatDescription,
    beatUrl: dbSongVersion.beatUrl,
    audioFiles: [],
    createdAt: dbSongVersion.createdAt,
    updatedAt: dbSongVersion.updatedAt,
  };
}

export async function updateProjectSongVersionAction(
  songVersionId: string,
  data: {
    versionLabel?: string;
    aiPrompt?: string;
    generatedLyrics?: string | null;
    beatDescription?: string | null;
    beatUrl?: string | null;
  }
): Promise<void> {
  await dbUpdateProjectSongVersion(songVersionId, data);
}

export async function deleteProjectSongVersionAction(songVersionId: string): Promise<void> {
  await dbDeleteProjectSongVersion(songVersionId);
}

export async function getProjectSongVersionsAction(
  projectId: string
): Promise<ProjectSongVersion[]> {
  const dbSongVersions = await dbGetProjectSongVersions(projectId);
  return dbSongVersions.map((songVersion) => ({
    id: songVersion.id,
    projectId: songVersion.projectId,
    versionLabel: songVersion.versionLabel,
    aiPrompt: songVersion.aiPrompt,
    generatedLyrics: songVersion.generatedLyrics,
    beatDescription: songVersion.beatDescription,
    beatUrl: songVersion.beatUrl,
    audioFiles: songVersion.audioFiles.map((audioFile) => ({
      id: audioFile.id,
      songVersionId: audioFile.songVersionId,
      url: audioFile.url,
      label: audioFile.label,
      assetType: audioFile.assetType,
      createdAt: audioFile.createdAt,
      updatedAt: audioFile.updatedAt,
    })),
    createdAt: songVersion.createdAt,
    updatedAt: songVersion.updatedAt,
  }));
}

export async function addProjectSongVersionAudioAction(
  songVersionId: string,
  data: { url: string; label?: string | null; assetType?: 'version' | 'stem' | 'reference' }
): Promise<ProjectSongVersionAudio> {
  const dbAudioFile = await dbAddProjectSongVersionAudio(songVersionId, data);
  return {
    id: dbAudioFile.id,
    songVersionId: dbAudioFile.songVersionId,
    url: dbAudioFile.url,
    label: dbAudioFile.label,
    assetType: dbAudioFile.assetType,
    createdAt: dbAudioFile.createdAt,
    updatedAt: dbAudioFile.updatedAt,
  };
}

export async function deleteProjectSongVersionAudioAction(
  songVersionAudioId: string
): Promise<void> {
  await dbDeleteProjectSongVersionAudio(songVersionAudioId);
}

export async function updateProjectAudioLinkAction(
  audioLinkId: string,
  data: { url?: string; label?: string | null }
): Promise<void> {
  await dbUpdateProjectAudioLink(audioLinkId, data);
}

export async function deleteProjectAudioLinkAction(audioLinkId: string): Promise<void> {
  await dbDeleteProjectAudioLink(audioLinkId);
}

export async function getProjectAudioLinksAction(projectId: string): Promise<ProjectAudioLink[]> {
  const dbAudioLinks = await dbGetProjectAudioLinks(projectId);
  return dbAudioLinks.map((audioLink) => ({
    id: audioLink.id,
    projectId: audioLink.projectId,
    url: audioLink.url,
    label: audioLink.label,
    createdAt: audioLink.createdAt,
    updatedAt: audioLink.updatedAt,
  }));
}
