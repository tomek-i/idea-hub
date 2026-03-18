import type {
  Project,
  ProjectAudioLink,
  ProjectSongVersion,
  ProjectSongVersionAudio,
  ProjectStatus,
  Todo,
} from '@/lib/types';

export interface StorageProvider {
  getAllProjects(): Promise<Project[]>;
  getProject(projectId: string): Promise<Project>;
  addProject(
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
  ): Promise<Project>;
  updateProject(updatedProject: Project): Promise<Project>;
  deleteProject(projectId: string): Promise<void>;
  updateProjectStatus(
    projectId: string,
    status: ProjectStatus,
    archiveNotes?: string | null
  ): Promise<Project>;
  addTodo(projectId: string, todoText: string): Promise<Todo>;
  updateTodo(projectId: string, updatedTodo: Todo): Promise<Todo>;
  deleteTodo(projectId: string, todoId: string): Promise<void>;
  purgeAllProjects(): Promise<void>;
  importProjects(projects: Project[]): Promise<void>;
  uploadProjectImage(projectId: string, formData: FormData): Promise<void>;
  updateProjectImageCaption(imageId: string, caption: string): Promise<void>;
  deleteProjectImage(imageId: string): Promise<void>;
  addProjectAudioLink(
    projectId: string,
    data: { url: string; label?: string | null }
  ): Promise<ProjectAudioLink>;
  updateProjectAudioLink(
    audioLinkId: string,
    data: { url?: string; label?: string | null }
  ): Promise<void>;
  deleteProjectAudioLink(audioLinkId: string): Promise<void>;
  addProjectSongVersion(
    projectId: string,
    data: {
      versionLabel: string;
      aiPrompt: string;
      generatedLyrics?: string | null;
      beatDescription?: string | null;
      beatUrl?: string | null;
    }
  ): Promise<ProjectSongVersion>;
  updateProjectSongVersion(
    songVersionId: string,
    data: {
      versionLabel?: string;
      aiPrompt?: string;
      generatedLyrics?: string | null;
      beatDescription?: string | null;
      beatUrl?: string | null;
    }
  ): Promise<void>;
  deleteProjectSongVersion(songVersionId: string): Promise<void>;
  addProjectSongVersionAudio(
    songVersionId: string,
    data: { url: string; label?: string | null; assetType?: 'version' | 'stem' | 'reference' }
  ): Promise<ProjectSongVersionAudio>;
  deleteProjectSongVersionAudio(songVersionAudioId: string): Promise<void>;
}
