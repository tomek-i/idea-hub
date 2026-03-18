'use client';
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  ExternalLink,
  Github,
  ImagePlus,
  Link2,
  Music,
  Plus,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useTransition } from 'react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type {
  Project,
  ProjectAudioLink,
  ProjectSongVersion,
  ProjectSongVersionAudio,
  SongVersionAudioType,
  Todo,
} from '@/lib/types';
import { ArchiveDialog } from './archive-dialog';
import { ImageUpload } from './image-upload';
import { ImageGallery } from './image-gallery';
import { NotesEditor } from './notes-editor';
import { RelatedProjects } from './related-projects';
import { TodoList } from './todo-list';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Switch } from './ui/switch';
import { Textarea } from './ui/textarea';
import {
  uploadProjectImageAction,
  updateProjectImageCaptionAction,
  deleteProjectImageAction,
  getProjectImagesAction,
} from '@/app/actions/project-actions';

interface ProjectDetailsSheetProps {
  project: Project | null;
  allProjects?: Project[]; // Optional - if not provided, RelatedProjects won't work
  onOpenChange: (isOpen: boolean) => void;
  onUpdateProject: (project: Project) => void;
  onProjectSelect?: (project: Project) => void; // Optional - for navigating to related projects
  projectActions: {
    deleteProject: (projectId: string) => void;
    updateProjectStatus: (
      projectId: string,
      status: 'refined' | 'archived' | 'draft',
      archiveNotes?: string | null
    ) => void;
    addTodo: (projectId: string, todoText: string) => void;
    updateTodo: (projectId: string, updatedTodo: Todo) => void;
    deleteTodo: (projectId: string, todoId: string) => void;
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
  imageActions?: {
    uploadImage: (projectId: string, formData: FormData) => Promise<void>;
    updateImageCaption: (imageId: string, caption: string) => Promise<void>;
    deleteImage: (imageId: string) => Promise<void>;
  };
}

export function ProjectDetailsSheet({
  project,
  allProjects = [],
  onOpenChange,
  onUpdateProject,
  onProjectSelect,
  projectActions,
  imageActions,
}: ProjectDetailsSheetProps) {
  const [localProject, setLocalProject] = useState<Project | null>(project);
  const [isUploading, setIsUploading] = useState(false);
  const [showImageUpload, setShowImageUpload] = useState(false);
  const [newAudioLinkUrl, setNewAudioLinkUrl] = useState('');
  const [newAudioLinkLabel, setNewAudioLinkLabel] = useState('');
  const [newVersionLabel, setNewVersionLabel] = useState('');
  const [newVersionPrompt, setNewVersionPrompt] = useState('');
  const [newVersionLyrics, setNewVersionLyrics] = useState('');
  const [newVersionBeatDescription, setNewVersionBeatDescription] = useState('');
  const [newVersionBeatUrl, setNewVersionBeatUrl] = useState('');
  const [versionAudioDrafts, setVersionAudioDrafts] = useState<
    Record<string, { url: string; label: string; assetType: SongVersionAudioType }>
  >({});
  const [isPending, startTransition] = useTransition();

  // Sync local state when project prop changes
  useEffect(() => {
    setLocalProject(project);
  }, [project]);

  const nameId = `name-${localProject?.id}`;
  const descriptionId = `description-${localProject?.id}`;
  const githubUrlId = `githubUrl-${localProject?.id}`;
  const groupId = `group-${localProject?.id}`;
  const ideaTypeId = `ideaType-${localProject?.id}`;
  const lyricsId = `lyrics-${localProject?.id}`;
  const aiPromptId = `aiPrompt-${localProject?.id}`;
  const soundDescriptionId = `soundDescription-${localProject?.id}`;
  const songScratchpadId = `songScratchpad-${localProject?.id}`;
  const privacyId = `privacy-${localProject?.id}`;

  if (!localProject) return null;

  const handleFieldChange = (field: keyof Project, value: string | boolean) => {
    const updatedProject = { ...localProject, [field]: value };
    setLocalProject(updatedProject);
    onUpdateProject(updatedProject);
  };

  const handleMoveToRefined = () => {
    projectActions.updateProjectStatus(localProject.id, 'refined');
    onOpenChange(false);
    toast.success(`"${localProject.name}" has been moved to Refined Projects.`);
  };

  const handleArchive = (archiveNotes: string) => {
    projectActions.updateProjectStatus(localProject.id, 'archived', archiveNotes || null);
    onOpenChange(false);
  };

  const handleUnarchive = () => {
    // Restore to draft by default (user can move to refined if needed)
    projectActions.updateProjectStatus(localProject.id, 'draft', null);
    onOpenChange(false);
    toast.success(`"${localProject.name}" has been unarchived and moved to Drafts.`);
  };

  const handleDelete = () => {
    projectActions.deleteProject(localProject.id);
    onOpenChange(false);
    toast.error(`"${localProject.name}" has been deleted.`);
  };

  const handleUpdateProjectFromNotes = (updatedProject: Project) => {
    setLocalProject(updatedProject);
    onUpdateProject(updatedProject);
  };

  const handleAddAudioLink = async () => {
    if (!newAudioLinkUrl.trim()) {
      return;
    }

    try {
      const newAudioLink = await projectActions.addProjectAudioLink(localProject.id, {
        url: newAudioLinkUrl.trim(),
        label: newAudioLinkLabel.trim() || null,
      });

      setLocalProject((prev) =>
        prev ? { ...prev, audioLinks: [newAudioLink, ...prev.audioLinks] } : prev
      );

      setNewAudioLinkUrl('');
      setNewAudioLinkLabel('');
      toast.success('Audio link added');
    } catch (_error) {
      toast.error('Failed to add audio link');
    }
  };

  const handleDeleteAudioLink = async (audioLinkId: string) => {
    try {
      await projectActions.deleteProjectAudioLink(audioLinkId);
      setLocalProject((prev) =>
        prev
          ? {
              ...prev,
              audioLinks: prev.audioLinks.filter((audioLink) => audioLink.id !== audioLinkId),
            }
          : prev
      );
      toast.success('Audio link removed');
    } catch (_error) {
      toast.error('Failed to remove audio link');
    }
  };

  const handleAddSongVersion = async () => {
    if (!newVersionLabel.trim() || !newVersionPrompt.trim()) {
      return;
    }

    try {
      const songVersion = await projectActions.addProjectSongVersion(localProject.id, {
        versionLabel: newVersionLabel.trim(),
        aiPrompt: newVersionPrompt.trim(),
        generatedLyrics: newVersionLyrics.trim() || null,
        beatDescription: newVersionBeatDescription.trim() || null,
        beatUrl: newVersionBeatUrl.trim() || null,
      });

      setLocalProject((prev) =>
        prev ? { ...prev, songVersions: [songVersion, ...prev.songVersions] } : prev
      );
      setNewVersionLabel('');
      setNewVersionPrompt('');
      setNewVersionLyrics('');
      setNewVersionBeatDescription('');
      setNewVersionBeatUrl('');
      toast.success('Song version added');
    } catch (_error) {
      toast.error('Failed to add song version');
    }
  };

  const handleDeleteSongVersion = async (songVersionId: string) => {
    try {
      await projectActions.deleteProjectSongVersion(songVersionId);
      setLocalProject((prev) =>
        prev
          ? {
              ...prev,
              songVersions: prev.songVersions.filter(
                (songVersion) => songVersion.id !== songVersionId
              ),
            }
          : prev
      );
      toast.success('Song version removed');
    } catch (_error) {
      toast.error('Failed to remove song version');
    }
  };

  const setVersionAudioDraft = (
    songVersionId: string,
    updates: Partial<{ url: string; label: string; assetType: SongVersionAudioType }>
  ) => {
    setVersionAudioDrafts((prev) => ({
      ...prev,
      [songVersionId]: {
        url: prev[songVersionId]?.url ?? '',
        label: prev[songVersionId]?.label ?? '',
        assetType: prev[songVersionId]?.assetType ?? 'version',
        ...updates,
      },
    }));
  };

  const handleAddSongVersionAudio = async (songVersionId: string) => {
    const draft = versionAudioDrafts[songVersionId];
    if (!draft || !draft.url.trim()) {
      return;
    }

    try {
      const newAudioFile = await projectActions.addProjectSongVersionAudio(songVersionId, {
        url: draft.url.trim(),
        label: draft.label.trim() || null,
        assetType: draft.assetType,
      });

      setLocalProject((prev) =>
        prev
          ? {
              ...prev,
              songVersions: prev.songVersions.map((songVersion) =>
                songVersion.id === songVersionId
                  ? { ...songVersion, audioFiles: [newAudioFile, ...songVersion.audioFiles] }
                  : songVersion
              ),
            }
          : prev
      );
      setVersionAudioDraft(songVersionId, { url: '', label: '' });
      toast.success('Version audio link added');
    } catch (_error) {
      toast.error('Failed to add version audio link');
    }
  };

  const handleDeleteSongVersionAudio = async (songVersionAudioId: string) => {
    try {
      await projectActions.deleteProjectSongVersionAudio(songVersionAudioId);
      setLocalProject((prev) =>
        prev
          ? {
              ...prev,
              songVersions: prev.songVersions.map((songVersion) => ({
                ...songVersion,
                audioFiles: songVersion.audioFiles.filter(
                  (audioFile) => audioFile.id !== songVersionAudioId
                ),
              })),
            }
          : prev
      );
      toast.success('Version audio link removed');
    } catch (_error) {
      toast.error('Failed to remove version audio link');
    }
  };

  const handleImageUpload = async (files: File[]) => {
    if (!imageActions || files.length === 0) return;

    setIsUploading(true);
    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        await imageActions.uploadImage(localProject.id, formData);
      }

      // Refresh project data to show new images
      startTransition(async () => {
        const updatedImages = await getProjectImagesAction(localProject.id);
        setLocalProject((prev) => (prev ? { ...prev, images: updatedImages } : null));
      });

      toast.success(`${files.length} image(s) uploaded successfully`);
      setShowImageUpload(false);
    } catch (error) {
      toast.error('Failed to upload images');
    } finally {
      setIsUploading(false);
    }
  };

  const handleUpdateImageCaption = async (imageId: string, caption: string) => {
    if (!imageActions) return;

    try {
      await imageActions.updateImageCaption(imageId, caption);

      // Refresh project data
      startTransition(async () => {
        const updatedImages = await getProjectImagesAction(localProject.id);
        setLocalProject((prev) => (prev ? { ...prev, images: updatedImages } : null));
      });

      toast.success('Caption updated');
    } catch (error) {
      toast.error('Failed to update caption');
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!imageActions) return;

    try {
      await imageActions.deleteImage(imageId);

      // Refresh project data
      startTransition(async () => {
        const updatedImages = await getProjectImagesAction(localProject.id);
        setLocalProject((prev) => (prev ? { ...prev, images: updatedImages } : null));
      });

      toast.success('Image deleted');
    } catch (error) {
      toast.error('Failed to delete image');
    }
  };

  return (
    <Sheet open={!!localProject} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl flex flex-col">
        <SheetHeader>
          <SheetTitle className="font-headline text-2xl">{localProject.name}</SheetTitle>
          <SheetDescription>
            {localProject.status === 'draft'
              ? 'Draft Idea'
              : localProject.status === 'refined'
                ? 'Refined Project'
                : 'Archived Project'}
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-6 space-y-6">
          <div className="space-y-2">
            <Label htmlFor={privacyId}>Repository Privacy</Label>
            <div className="flex items-center gap-2">
              <Switch
                id={privacyId}
                checked={!!localProject.private}
                onCheckedChange={(checked) => handleFieldChange('private', checked)}
              />
              <span className="text-sm">
                {localProject.private
                  ? 'Private (only you can see this repo)'
                  : 'Public (anyone can see this repo)'}
              </span>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor={nameId}>Project Name</Label>
            <Input
              id={nameId}
              value={localProject.name}
              onChange={(e) => handleFieldChange('name', e.target.value)}
              className="text-lg"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={groupId}>Group / Category</Label>
            <Input
              id={groupId}
              value={localProject.group}
              onChange={(e) => handleFieldChange('group', e.target.value)}
              placeholder="e.g., Music, Product, Writing"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={ideaTypeId}>Idea Type</Label>
            <select
              id={ideaTypeId}
              value={localProject.ideaType}
              onChange={(e) => handleFieldChange('ideaType', e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="project">project</option>
              <option value="song">song</option>
              <option value="ai_prompt">ai_prompt</option>
              <option value="sound_description">sound_description</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor={descriptionId}>Description</Label>
            <Textarea
              id={descriptionId}
              value={localProject.description}
              onChange={(e) => handleFieldChange('description', e.target.value)}
              placeholder="A short description of the project."
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={lyricsId}>Lyrics / Verses</Label>
            <Textarea
              id={lyricsId}
              value={localProject.lyrics || ''}
              onChange={(e) => handleFieldChange('lyrics', e.target.value)}
              placeholder="Draft lines, verses, and chorus ideas..."
              rows={4}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={aiPromptId}>AI Prompt</Label>
            <Textarea
              id={aiPromptId}
              value={localProject.aiPrompt || ''}
              onChange={(e) => handleFieldChange('aiPrompt', e.target.value)}
              placeholder="Prompt snippets you want to reuse..."
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={soundDescriptionId}>Sound Description</Label>
            <Textarea
              id={soundDescriptionId}
              value={localProject.soundDescription || ''}
              onChange={(e) => handleFieldChange('soundDescription', e.target.value)}
              placeholder="Mood, instrumentation, tempo, texture..."
              rows={3}
            />
          </div>

          {localProject.ideaType === 'song' && (
            <div className="space-y-4 rounded-lg border p-4">
              <Label className="text-sm font-semibold flex items-center gap-2">
                <Music className="w-4 h-4" /> Song Workspace
              </Label>

              <div className="space-y-2">
                <Label htmlFor={songScratchpadId}>Scratchpad (verses, fragments, ideas)</Label>
                <Textarea
                  id={songScratchpadId}
                  value={localProject.songScratchpad || ''}
                  onChange={(e) => handleFieldChange('songScratchpad', e.target.value)}
                  placeholder="Verse lines, hooks, rhyme ideas, fragments..."
                  rows={5}
                />
              </div>

              <div className="space-y-2">
                <Label>
                  AI Versions (prompt {'=>'} generated lyrics + beat + multiple audio files)
                </Label>
                <div className="space-y-2 rounded-md border p-3">
                  <Input
                    value={newVersionLabel}
                    onChange={(e) => setNewVersionLabel(e.target.value)}
                    placeholder="Version label (e.g., v1, v2)"
                  />
                  <Textarea
                    value={newVersionPrompt}
                    onChange={(e) => setNewVersionPrompt(e.target.value)}
                    placeholder="AI prompt used for this version"
                    rows={3}
                  />
                  <Textarea
                    value={newVersionLyrics}
                    onChange={(e) => setNewVersionLyrics(e.target.value)}
                    placeholder="Generated lyrics (optional)"
                    rows={3}
                  />
                  <Input
                    value={newVersionBeatDescription}
                    onChange={(e) => setNewVersionBeatDescription(e.target.value)}
                    placeholder="Beat description (optional)"
                  />
                  <Input
                    value={newVersionBeatUrl}
                    onChange={(e) => setNewVersionBeatUrl(e.target.value)}
                    placeholder="Beat/audio URL (optional)"
                  />
                  <Button type="button" variant="outline" onClick={handleAddSongVersion}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Version
                  </Button>
                </div>

                {localProject.songVersions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No song versions yet.</p>
                ) : (
                  <div className="space-y-2">
                    {localProject.songVersions.map((songVersion) => (
                      <div key={songVersion.id} className="rounded-md border p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold">{songVersion.versionLabel}</p>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteSongVersion(songVersion.id)}
                            aria-label="Delete song version"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                          Prompt: {songVersion.aiPrompt}
                        </p>
                        {songVersion.generatedLyrics && (
                          <p className="text-xs whitespace-pre-wrap">
                            Lyrics: {songVersion.generatedLyrics}
                          </p>
                        )}
                        {songVersion.beatDescription && (
                          <p className="text-xs">Beat: {songVersion.beatDescription}</p>
                        )}
                        {songVersion.beatUrl && (
                          <Button type="button" variant="outline" size="sm" asChild>
                            <Link
                              href={songVersion.beatUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Open Beat Link
                            </Link>
                          </Button>
                        )}
                        <div className="space-y-2 rounded-md border p-2">
                          <p className="text-xs font-medium">Audio files for this version</p>
                          <div className="grid grid-cols-1 md:grid-cols-[1.5fr_1fr_1fr_auto] gap-2">
                            <Input
                              value={versionAudioDrafts[songVersion.id]?.url ?? ''}
                              onChange={(e) =>
                                setVersionAudioDraft(songVersion.id, { url: e.target.value })
                              }
                              placeholder="Audio URL"
                            />
                            <Input
                              value={versionAudioDrafts[songVersion.id]?.label ?? ''}
                              onChange={(e) =>
                                setVersionAudioDraft(songVersion.id, { label: e.target.value })
                              }
                              placeholder="Label (e.g., vocals stem)"
                            />
                            <select
                              value={versionAudioDrafts[songVersion.id]?.assetType ?? 'version'}
                              onChange={(e) =>
                                setVersionAudioDraft(songVersion.id, {
                                  assetType: e.target.value as SongVersionAudioType,
                                })
                              }
                              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            >
                              <option value="version">version</option>
                              <option value="stem">stem</option>
                              <option value="reference">reference</option>
                            </select>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => handleAddSongVersionAudio(songVersion.id)}
                            >
                              Add
                            </Button>
                          </div>

                          {songVersion.audioFiles.length === 0 ? (
                            <p className="text-xs text-muted-foreground">
                              No audio files linked yet.
                            </p>
                          ) : (
                            <div className="space-y-1">
                              {songVersion.audioFiles.map((audioFile) => (
                                <div
                                  key={audioFile.id}
                                  className="flex items-center justify-between gap-2 rounded border p-2"
                                >
                                  <div className="min-w-0">
                                    <p className="text-xs font-medium truncate">
                                      [{audioFile.assetType}] {audioFile.label || 'Untitled audio'}
                                    </p>
                                    <p className="text-xs text-muted-foreground truncate">
                                      {audioFile.url}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Button type="button" size="sm" variant="outline" asChild>
                                      <Link
                                        href={audioFile.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                      >
                                        Open
                                      </Link>
                                    </Button>
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="ghost"
                                      onClick={() => handleDeleteSongVersionAudio(audioFile.id)}
                                      aria-label="Delete song version audio"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <NotesEditor project={localProject} onUpdateProject={handleUpdateProjectFromNotes} />

          {/* Image Management Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold flex items-center gap-2">
                <ImagePlus className="w-4 h-4" /> Project Images
              </Label>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowImageUpload(!showImageUpload)}
                disabled={isUploading}
              >
                <ImagePlus className="mr-2 h-4 w-4" />
                {showImageUpload ? 'Cancel' : 'Add Images'}
              </Button>
            </div>

            {showImageUpload && <ImageUpload onUpload={handleImageUpload} className="mt-4" />}

            <ImageGallery
              images={localProject.images}
              onDelete={imageActions ? handleDeleteImage : undefined}
              onUpdateCaption={imageActions ? handleUpdateImageCaption : undefined}
              className="mt-4"
            />
          </div>

          <div className="space-y-4">
            <Label className="text-sm font-semibold flex items-center gap-2">
              <Link2 className="w-4 h-4" /> Audio Links
            </Label>
            <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_auto] gap-2">
              <Input
                value={newAudioLinkUrl}
                onChange={(e) => setNewAudioLinkUrl(e.target.value)}
                placeholder="https://example.com/audio-file-or-track"
              />
              <Input
                value={newAudioLinkLabel}
                onChange={(e) => setNewAudioLinkLabel(e.target.value)}
                placeholder="Label (optional)"
              />
              <Button type="button" variant="outline" onClick={handleAddAudioLink}>
                <Plus className="h-4 w-4 md:mr-2" />
                <span className="hidden md:inline">Add</span>
              </Button>
            </div>

            <div className="space-y-2">
              {localProject.audioLinks.length === 0 ? (
                <p className="text-sm text-muted-foreground">No audio links yet.</p>
              ) : (
                localProject.audioLinks.map((audioLink) => (
                  <div
                    key={audioLink.id}
                    className="flex items-center justify-between gap-2 rounded-md border p-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {audioLink.label || 'Audio link'}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{audioLink.url}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button type="button" variant="outline" size="sm" asChild>
                        <Link href={audioLink.url} target="_blank" rel="noopener noreferrer">
                          Open
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteAudioLink(audioLink.id)}
                        aria-label="Delete audio link"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {localProject.status === 'archived' && localProject.archiveNotes && (
            <div className="space-y-2 p-4 bg-muted rounded-lg border">
              <Label className="text-sm font-semibold flex items-center gap-2">
                <Archive className="w-4 h-4" /> Archive Notes
              </Label>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {localProject.archiveNotes}
              </p>
            </div>
          )}

          <TodoList project={localProject} projectActions={projectActions} />

          {allProjects.length > 0 && (
            <RelatedProjects
              project={localProject}
              allProjects={allProjects}
              onProjectSelect={(relatedProject) => {
                onProjectSelect?.(relatedProject);
                onOpenChange(false);
              }}
            />
          )}

          <div className="space-y-2">
            <Label htmlFor="githubUrl">
              <div className="flex items-center gap-2">
                <Github className="w-4 h-4" /> GitHub Repository
              </div>
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id={githubUrlId}
                value={localProject.githubUrl || ''}
                onChange={(e) => handleFieldChange('githubUrl', e.target.value)}
                placeholder="https://github.com/user/repo"
              />
              {localProject.githubUrl && (
                <Button asChild variant="outline" size="icon">
                  <Link
                    href={localProject.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open GitHub repository in new tab"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="publishedUrl">
              <div className="flex items-center gap-2">
                <ExternalLink className="w-4 h-4" /> Published URL
              </div>
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="publishedUrl"
                value={localProject.publishedUrl || ''}
                onChange={(e) => handleFieldChange('publishedUrl', e.target.value)}
                placeholder="https://example.com"
              />
              {localProject.publishedUrl && (
                <Button asChild variant="outline" size="icon">
                  <Link
                    href={localProject.publishedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open published project in new tab"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
        <SheetFooter className="mt-auto pt-4 border-t">
          <div className="flex justify-between w-full">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="icon" aria-label="Delete project">
                  <Trash2 />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete the project "{localProject.name}". This action
                    cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <div className="flex gap-2">
              {localProject.status === 'archived' ? (
                <Button onClick={handleUnarchive} variant="outline">
                  <ArchiveRestore className="mr-2 h-4 w-4" /> Unarchive
                </Button>
              ) : (
                <>
                  {localProject.status === 'draft' && (
                    <Button onClick={handleMoveToRefined}>
                      Move to Refined <ArrowRight className="ml-2" />
                    </Button>
                  )}
                  <ArchiveDialog projectName={localProject.name} onArchive={handleArchive} />
                </>
              )}
            </div>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
