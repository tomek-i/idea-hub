export interface Todo {
  id: string;
  text: string;
  completed: boolean;
}

export type ProjectStatus = 'draft' | 'refined' | 'archived';
export type IdeaType = 'project' | 'song' | 'ai_prompt' | 'sound_description';
export type SongVersionAudioType = 'version' | 'stem' | 'reference';

export interface ProjectImage {
  id: string;
  projectId: string;
  url: string;
  caption: string | null;
  alt: string | null;
  width: number | null;
  height: number | null;
  fileSize: number | null;
  mimeType: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectAudioLink {
  id: string;
  projectId: string;
  url: string;
  label: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectSongVersionAudio {
  id: string;
  songVersionId: string;
  url: string;
  label: string | null;
  assetType: SongVersionAudioType;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectSongVersion {
  id: string;
  projectId: string;
  versionLabel: string;
  aiPrompt: string;
  generatedLyrics: string | null;
  beatDescription: string | null;
  beatUrl: string | null;
  audioFiles: ProjectSongVersionAudio[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Project {
  id: string;
  name: string;
  group: string;
  ideaType: IdeaType;
  description: string;
  notes: string;
  lyrics: string | null;
  aiPrompt: string | null;
  soundDescription: string | null;
  songScratchpad: string | null;
  todos: Todo[];
  githubUrl: string | null;
  publishedUrl: string | null;
  status: ProjectStatus;
  archiveNotes: string | null;
  private: boolean;
  images: ProjectImage[];
  audioLinks: ProjectAudioLink[];
  songVersions: ProjectSongVersion[];
  relatedProjects?: Project[]; // Related projects (optional, loaded separately)
}
