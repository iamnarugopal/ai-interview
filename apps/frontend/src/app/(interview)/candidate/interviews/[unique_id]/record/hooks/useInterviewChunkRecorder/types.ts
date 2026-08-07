export type MediaType = "camera" | "screen";

export interface UploadChunk {
  blob: Blob;

  chunkIndex: number;

  startedAt: string;

  durationSeconds: number;

  mediaType: MediaType;

  retries: number;
}

export interface UseInterviewChunkRecorderProps {
  sessionUniqueId: string;

  mediaType: MediaType;

  chunkDuration?: number;

  videoBitsPerSecond?: number;
}

export interface UseInterviewChunkRecorderReturn {
  isRecording: boolean;

  isUploading: boolean;

  uploadedChunks: number;

  pendingUploads: number;

  start: (stream: MediaStream, sessionUniqueId?: string) => Promise<void>;

  stop: () => Promise<void>;

  flushUploads: () => Promise<void>;
}
