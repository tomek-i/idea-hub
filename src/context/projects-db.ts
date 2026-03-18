import type { ProjectStatus } from '@/generated/prisma/enums';
import { prisma } from '@/lib/prisma';

export async function getAllProjects(includeRelated = false) {
  if (includeRelated) {
    return prisma.project.findMany({
      include: {
        todos: true,
        images: true,
        audioLinks: true,
        songVersions: {
          include: { audioFiles: true },
        },
        relatedTo: {
          include: {
            to: {
              include: {
                todos: true,
                images: true,
                audioLinks: true,
                songVersions: { include: { audioFiles: true } },
              },
            },
          },
        },
      },
    });
  }
  return prisma.project.findMany({
    include: {
      todos: true,
      images: true,
      audioLinks: true,
      songVersions: { include: { audioFiles: true } },
    },
  });
}

export async function getRelatedProjects(projectId: string) {
  const relations = await prisma.projectRelation.findMany({
    where: { fromId: projectId },
    include: {
      to: {
        include: {
          todos: true,
          images: true,
          audioLinks: true,
          songVersions: { include: { audioFiles: true } },
        },
      },
    },
  });
  return relations.map((r) => r.to);
}

export async function addProjectRelation(fromId: string, toId: string) {
  // Prevent self-relation
  if (fromId === toId) {
    throw new Error('A project cannot be related to itself');
  }
  // Check if relation already exists
  const existing = await prisma.projectRelation.findUnique({
    where: { fromId_toId: { fromId, toId } },
  });
  if (existing) {
    throw new Error('This relation already exists');
  }
  return prisma.projectRelation.create({
    data: { fromId, toId },
  });
}

export async function removeProjectRelation(fromId: string, toId: string) {
  return prisma.projectRelation.delete({
    where: { fromId_toId: { fromId, toId } },
  });
}

export async function addProject(data: {
  name: string;
  group: string;
  ideaType: 'project' | 'song' | 'ai_prompt' | 'sound_description';
  description: string;
  notes: string;
  lyrics?: string | null;
  aiPrompt?: string | null;
  soundDescription?: string | null;
  songScratchpad?: string | null;
  private?: boolean;
}) {
  return prisma.project.create({
    data: {
      ...data,
      status: 'draft',
      githubUrl: null,
      publishedUrl: null,
      private: data.private ?? false,
    },
  });
}
export async function updateProject(
  id: string,
  data: Partial<{
    name: string;
    group: string;
    ideaType: 'project' | 'song' | 'ai_prompt' | 'sound_description';
    description: string;
    notes: string;
    lyrics: string | null;
    aiPrompt: string | null;
    soundDescription: string | null;
    songScratchpad: string | null;
    status: ProjectStatus;
    githubUrl: string;
    publishedUrl: string;
    archiveNotes: string | null;
    private: boolean;
  }>
) {
  // If status is present, ensure it is the correct enum type
  const fixedData = { ...data };
  if (fixedData.status && typeof fixedData.status === 'string') {
    if (['draft', 'refined', 'archived'].includes(fixedData.status)) {
      fixedData.status = fixedData.status as ProjectStatus;
    } else {
      delete fixedData.status;
    }
  }
  return prisma.project.update({
    where: { id },
    data: fixedData,
  });
}

export async function deleteProject(id: string) {
  return prisma.project.delete({ where: { id } });
}

export async function addTodo(projectId: string, text: string) {
  return prisma.todo.create({
    data: {
      text,
      completed: false,
      projectId,
    },
  });
}

export async function updateTodo(id: string, data: Partial<{ text: string; completed: boolean }>) {
  return prisma.todo.update({
    where: { id },
    data,
  });
}

export async function deleteTodo(id: string) {
  return prisma.todo.delete({ where: { id } });
}

export async function purgeAllProjects() {
  // Delete all todos first (due to foreign key constraint)
  await prisma.todo.deleteMany({});
  // Then delete all projects
  await prisma.project.deleteMany({});
}

interface ImportProject {
  id: string;
  name: string;
  group?: string;
  ideaType?: 'project' | 'song' | 'ai_prompt' | 'sound_description';
  description: string;
  notes: string;
  lyrics?: string | null;
  aiPrompt?: string | null;
  soundDescription?: string | null;
  songScratchpad?: string | null;
  githubUrl: string | null;
  publishedUrl: string | null;
  status: ProjectStatus;
  archiveNotes: string | null;
  private: boolean;
  audioLinks?: Array<{
    id: string;
    url: string;
    label: string | null;
  }>;
  songVersions?: Array<{
    id: string;
    versionLabel: string;
    aiPrompt: string;
    generatedLyrics?: string | null;
    beatDescription?: string | null;
    beatUrl?: string | null;
    audioFiles?: Array<{
      id: string;
      url: string;
      label?: string | null;
      assetType?: 'version' | 'stem' | 'reference';
    }>;
  }>;
  todos?: Array<{
    id: string;
    text: string;
    completed: boolean;
  }>;
}

export async function importProjects(projects: ImportProject[]) {
  // First purge all existing data
  await purgeAllProjects();

  // Then import all projects with their todos
  for (const project of projects) {
    const { todos, ...projectData } = project;
    const createdProject = await prisma.project.create({
      data: {
        id: projectData.id,
        name: projectData.name,
        group: projectData.group ?? 'General',
        ideaType: projectData.ideaType ?? 'project',
        description: projectData.description,
        notes: projectData.notes,
        lyrics: projectData.lyrics ?? null,
        aiPrompt: projectData.aiPrompt ?? null,
        soundDescription: projectData.soundDescription ?? null,
        songScratchpad: projectData.songScratchpad ?? null,
        githubUrl: projectData.githubUrl,
        publishedUrl: projectData.publishedUrl,
        status: projectData.status,
        archiveNotes: projectData.archiveNotes || null,
        private: projectData.private ?? false,
      },
    });

    // Create todos for this project
    if (todos && todos.length > 0) {
      await prisma.todo.createMany({
        data: todos.map((todo) => ({
          id: todo.id,
          text: todo.text,
          completed: todo.completed,
          projectId: createdProject.id,
        })),
      });
    }

    if (project.audioLinks && project.audioLinks.length > 0) {
      await prisma.projectAudioLink.createMany({
        data: project.audioLinks.map((audioLink) => ({
          id: audioLink.id,
          url: audioLink.url,
          label: audioLink.label,
          projectId: createdProject.id,
        })),
      });
    }

    if (project.songVersions && project.songVersions.length > 0) {
      for (const songVersion of project.songVersions) {
        const createdSongVersion = await prisma.projectSongVersion.create({
          data: {
            id: songVersion.id,
            versionLabel: songVersion.versionLabel,
            aiPrompt: songVersion.aiPrompt,
            generatedLyrics: songVersion.generatedLyrics ?? null,
            beatDescription: songVersion.beatDescription ?? null,
            beatUrl: songVersion.beatUrl ?? null,
            projectId: createdProject.id,
          },
        });

        if (songVersion.audioFiles && songVersion.audioFiles.length > 0) {
          await prisma.projectSongVersionAudio.createMany({
            data: songVersion.audioFiles.map((audioFile) => ({
              id: audioFile.id,
              url: audioFile.url,
              label: audioFile.label ?? null,
              assetType: audioFile.assetType ?? 'version',
              songVersionId: createdSongVersion.id,
            })),
          });
        }
      }
    }
  }
}

// Image management functions
export async function addProjectImage(
  projectId: string,
  data: {
    url: string;
    caption?: string | null;
    alt?: string | null;
    width?: number | null;
    height?: number | null;
    fileSize?: number | null;
    mimeType?: string | null;
  }
) {
  return prisma.projectImage.create({
    data: {
      projectId,
      ...data,
    },
  });
}

export async function updateProjectImage(
  imageId: string,
  data: {
    caption?: string | null;
    alt?: string | null;
  }
) {
  return prisma.projectImage.update({
    where: { id: imageId },
    data,
  });
}

export async function deleteProjectImage(imageId: string) {
  return prisma.projectImage.delete({
    where: { id: imageId },
  });
}

export async function getProjectImages(projectId: string) {
  return prisma.projectImage.findMany({
    where: { projectId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function addProjectAudioLink(
  projectId: string,
  data: {
    url: string;
    label?: string | null;
  }
) {
  return prisma.projectAudioLink.create({
    data: {
      projectId,
      ...data,
    },
  });
}

export async function updateProjectAudioLink(
  audioLinkId: string,
  data: {
    url?: string;
    label?: string | null;
  }
) {
  return prisma.projectAudioLink.update({
    where: { id: audioLinkId },
    data,
  });
}

export async function deleteProjectAudioLink(audioLinkId: string) {
  return prisma.projectAudioLink.delete({
    where: { id: audioLinkId },
  });
}

export async function getProjectAudioLinks(projectId: string) {
  return prisma.projectAudioLink.findMany({
    where: { projectId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function addProjectSongVersion(
  projectId: string,
  data: {
    versionLabel: string;
    aiPrompt: string;
    generatedLyrics?: string | null;
    beatDescription?: string | null;
    beatUrl?: string | null;
  }
) {
  return prisma.projectSongVersion.create({
    data: {
      projectId,
      ...data,
    },
  });
}

export async function updateProjectSongVersion(
  songVersionId: string,
  data: {
    versionLabel?: string;
    aiPrompt?: string;
    generatedLyrics?: string | null;
    beatDescription?: string | null;
    beatUrl?: string | null;
  }
) {
  return prisma.projectSongVersion.update({
    where: { id: songVersionId },
    data,
  });
}

export async function deleteProjectSongVersion(songVersionId: string) {
  return prisma.projectSongVersion.delete({
    where: { id: songVersionId },
  });
}

export async function getProjectSongVersions(projectId: string) {
  return prisma.projectSongVersion.findMany({
    where: { projectId },
    include: { audioFiles: true },
    orderBy: { createdAt: 'desc' },
  });
}

export async function addProjectSongVersionAudio(
  songVersionId: string,
  data: {
    url: string;
    label?: string | null;
    assetType?: 'version' | 'stem' | 'reference';
  }
) {
  return prisma.projectSongVersionAudio.create({
    data: {
      songVersionId,
      ...data,
    },
  });
}

export async function deleteProjectSongVersionAudio(songVersionAudioId: string) {
  return prisma.projectSongVersionAudio.delete({
    where: { id: songVersionAudioId },
  });
}
