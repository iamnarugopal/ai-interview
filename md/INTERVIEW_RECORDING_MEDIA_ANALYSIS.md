# INTERVIEW RECORDING & MEDIA MANAGEMENT ANALYSIS

**Analysis Scope:** Recording start → Chunk generation → Chunk upload → Cloudinary storage → MySQL metadata → Merge/Processing → Final media availability

**Analysis Date:** 8 November 2026

**Source:** `apps/frontend/` and `apps/backend/` actual repository source code

---

# 1. MODULE OVERVIEW

| Property | Value |
|---|---|
| **Module name** | Interview Recording & Media Management |
| **Purpose** | Capture candidate camera and screen during AI interviews, split into time-based chunks, upload asynchronously to Cloudinary, track metadata in MySQL, merge chunks into final videos after interview completion |
| **Target user** | Interview Candidate |
| **Recording types** | Camera (video + audio), Screen (video only, no audio) |
| **Frontend entry point** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/page.tsx` |
| **Main hooks** | `useInterviewChunkRecorder` (camera + screen, separate instances), `useInterviewFlow`, `useInterview`, `useScreenShare`, `useCandidateRecorder` (answer audio) |
| **Main components** | `CandidateCamera`, `HiddenAudio`, `StartInterview`, `AIInterviewer`, `QuestionCard` |
| **Backend services** | `candidateInterviewService` — `uploadMediaChunk`, `completeInterview`, `mergeInterviewMedia`, `scheduleInterviewMediaMerge`, `processPendingMediaMerges` |
| **Cloudinary integration** | `plugins/cloudinary.plugin.js` — `upload`, `concatenateVideos`, `destroy` |
| **Database tables** | `interview_media_chunks` (chunk metadata), `interview_session_media` (final media metadata) |
| **Starting point** | Candidate clicks "Start Interview" on the record page |
| **Ending point** | Final merged camera and screen videos in Cloudinary; metadata in `interview_session_media` with `merge_status = 'ready'`; individual chunks cleaned up |

## High-Level Flow

```
Device Check → Record Page → Start Interview
    → Camera MediaStream (getUserMedia) + Screen MediaStream (getDisplayMedia)
    → Interview Chunk Recorders start (camera + screen, separate instances)
    → Chunk every 10s (new MediaRecorder per chunk)
    → Upload via POST /candidate/interview/session/{id}/media/chunk
    → Cloudinary Storage → MySQL metadata (interview_media_chunks)
    → Answer Questions → Outro → Recorders Stop
    → Complete Interview API → Media Merge (setImmediate + background poller)
    → Merged Final Videos → Cloudinary Streaming URLs → interview_session_media ready
```

---

# 2. RECORDING ARCHITECTURE

```
Candidate Browser
    │
    ├── Camera MediaStream (getUserMedia: video + audio)
    │       └── useInterviewChunkRecorder (mediaType: "camera")
    │               ├── New MediaRecorder per 10s chunk
    │               ├── videoBitsPerSecond: 1,500,000
    │               ├── audioBitsPerSecond: 128,000
    │               ├── MIME: video/webm;codecs=vp9,opus (or fallback)
    │               ├── ondataavailable → enqueueChunk(blob) → uploadQueue → processQueue
    │               └── POST /candidate/interview/session/{id}/media/chunk
    │
    └── Screen MediaStream (getDisplayMedia: video only, audio: false)
            └── useInterviewChunkRecorder (mediaType: "screen")
                    ├── New MediaRecorder per 10s chunk
                    ├── videoBitsPerSecond: 800,000
                    ├── No audio
                    ├── MIME: video/webm;codecs=vp9 (or fallback)
                    ├── ondataavailable → enqueueChunk(blob) → uploadQueue → processQueue
                    └── POST /candidate/interview/session/{id}/media/chunk

Global Upload Lock (chunkUploadLock.ts) — only ONE chunk uploads at a time

Fastify Backend
    ├── JWT Authentication (candidate)
    ├── Session ownership + status validation
    ├── Media type + chunk index + MIME validation
    ├── Duplicate chunk detection
    │
    ├── Cloudinary upload: folder ai-interview/interviews/company_{id}/job_{id}/session_{unique_id}/{type}/
    │       public_id: {type}_chunk_{NNNNN}
    │       resource_type: video
    │
    ├── MySQL INSERT → interview_media_chunks
    │
    └── Response → { id, url, format, size, alreadyUploaded }

Interview Completion
    ├── POST /complete → Gemini result → session completed
    ├── scheduleInterviewMediaMerge (setImmediate)
    │       ├── INSERT IGNORE interview_session_media (pending, camera + screen)
    │       ├── mergeSessionMediaType per type:
    │       │       ├── SELECT chunks ORDER BY chunk_index ASC
    │       │       ├── Cloudinary concatenateVideos (batched, max 15/pass)
    │       │       ├── Final public_id: {type}_final
    │       │       ├── UPDATE interview_session_media (ready + URLs)
    │       │       └── Cleanup: DELETE chunks + destroy Cloudinary assets
    │       │
    │       └── Background Poller: every 60s, 5 sessions/tick, stale processing retry
    │
    └── Final Media available via interview_session_media rows
```

---

# 3. RECORDING START FLOW

## Exact Sequence

1. **Candidate navigates** to `/candidate/interviews/{unique_id}/device-check`
2. **Device check page** calls `getStream()` from `useMediaRecorderCore` — requests camera + microphone permission (`getUserMedia`), runs mic analysis
3. **Candidate clicks "Continue to interview"** → dispatches `setDevices()` to Redux store → `cleanup()` stops device-check stream → navigates to `/record`
4. **Record page** loads → `useInterviewFlow` initializes all hooks
5. **Candidate clicks "Start Interview"** → `actions.startInterview()`:

```
startInterview() [useInterviewFlow.ts:243]
    │
    ├── beginStarting() — sets startStatus = 'starting'
    │
    ├── startCamera() [useInterview.ts:62]
    │       └── navigator.mediaDevices.getUserMedia({
    │               video: { deviceId: videoDeviceId },
    │               audio: { deviceId: audioDeviceId }
    │           })
    │       └── cameraStreamRef.current = stream
    │
    ├── screenShare.start() [useScreenShare.ts:56]
    │       └── navigator.mediaDevices.getDisplayMedia({
    │               video: { frameRate: 15 },
    │               audio: false
    │           })
    │       └── Validates displaySurface === 'monitor' (rejects tabs/windows)
    │       └── Sets videoTrack.onended handler
    │
    ├── createSession() [useInterview.ts:136]
    │       └── POST /candidate/interview/{inviteUniqueId}/start
    │       └── Returns session.uniqueId = 'INT_{timestamp}'
    │       └── Session status: 'in_progress', duration: 3600s (1 hour)
    │
    ├── cameraChunkRecorder.start(cameraStream, sessionUniqueId)
    │       └── Sets streamRef, resolves MediaRecorder config
    │       └── recordNextChunk() — creates first MediaRecorder instance
    │
    ├── screenChunkRecorder.start(screenStream, sessionUniqueId)
    │       └── Separate stream, separate queue, separate config
    │       └── recordNextChunk() — creates first MediaRecorder instance
    │
    └── markInterviewStarted() — startStatus = 'started'
```

## Key Files and Functions

| Step | File | Function |
|---|---|---|
| Camera stream creation | `useInterview.ts:62` | `startCamera()` |
| Screen stream creation | `useScreenShare.ts:56` | `start()` |
| Interview session creation | `useInterview.ts:136` | `createSession()` → API |
| Camera chunk recorder start | `useInterviewChunkRecorder.ts:414` | `start()` |
| Screen chunk recorder start | `useInterviewChunkRecorder.ts:414` | `start()` |
| Orchestration | `useInterviewFlow.ts:243` | `startInterview()` |
| Record page | `record/page.tsx` | Main component |
| Device check | `device-check/page.tsx` | Pre-interview |

---

# 4. CAMERA RECORDING

| Property | Actual Implementation | Source |
|---|---|---|
| **Stream API** | `navigator.mediaDevices.getUserMedia()` | `useInterview.ts:78` |
| **Video device** | `{ video: { deviceId: videoDeviceId } }` or `video: true` | `useInterview.ts:79-83` |
| **Audio device** | `{ audio: { deviceId: audioDeviceId } }` or `audio: true` | `useInterview.ts:85-89` |
| **Audio processing** | `echoCancellation: true, noiseSuppression: true, autoGainControl: true` (in `useMediaRecorderCore` only) | `useMediaRecorderCore.ts:318-326` |
| **MediaRecorder** | New instance created per 10s chunk | `useInterviewChunkRecorder.ts:327-330` |
| **MIME type (primary)** | `video/webm;codecs=vp9,opus` | `useInterviewChunkRecorder.ts:19-36` |
| **MIME fallbacks** | `vp8,opus → vp9 → vp8 → webm → ""` | `useInterviewChunkRecorder.ts:27-35` |
| **Video bitrate** | 1,500,000 bps (~1.5 Mbps) | `useInterviewFlow.ts:119` |
| **Audio bitrate** | 128,000 bps (~128 kbps) | `useInterviewChunkRecorder.ts:74` |
| **Chunk interval** | 10,000 ms (10 seconds) via manual `setTimeout` | `useInterviewChunkRecorder.ts:375-379` |
| **Recorder start** | `recorder.start()` — NO timeslice parameter | `useInterviewChunkRecorder.ts:366` |
| **Pause/Resume** | NOT IMPLEMENTED | — |
| **Stop** | `recorder.stop()` after 10s timeout → `onstop` → `recordNextChunk()` | `useInterviewChunkRecorder.ts:376-378, 346-363` |
| **Error handling** | `recorder.onerror` logs to console; `assertStreamIsRecordable` checks video track | `useInterviewChunkRecorder.ts:342-344, 38-48` |
| **Stream cleanup** | `track.stop()` on all tracks via `stopStreams()` | `useInterview.ts:50-60` |

### Camera Recorder Lifecycle Per Chunk

```
recordNextChunk()
    ├── assertStreamIsRecordable(stream) — checks video track exists & is live
    ├── new MediaRecorder(streamRef, { mimeType, videoBitsPerSecond, audioBitsPerSecond })
    ├── recorder.start()
    ├── setTimeout(() => recorder.stop(), 10000)
    │
    ├── ondataavailable → enqueueChunk(blob) → processQueue()
    ├── onerror → console.error
    └── onstop → if still active & not stopping → recordNextChunk() [RECURSIVE]
```

---

# 5. SCREEN RECORDING

| Property | Actual Implementation | Source |
|---|---|---|
| **Stream API** | `navigator.mediaDevices.getDisplayMedia()` | `useScreenShare.ts:61` |
| **Display surface** | `displaySurface: "monitor"` enforced (rejects tabs/windows) | `useScreenShare.ts:79-84` |
| **Video constraints** | `{ frameRate: 15 }` | `useScreenShare.ts:62-64` |
| **Audio capture** | `audio: false` — **NO audio** | `useScreenShare.ts:65` |
| **MediaRecorder** | New instance per 10s chunk | `useInterviewChunkRecorder.ts:327-330` |
| **MIME type (primary)** | `video/webm;codecs=vp9` | `useInterviewChunkRecorder.ts:35` |
| **MIME fallbacks** | `vp8 → webm → ""` (no opus codecs since no audio) | `useInterviewChunkRecorder.ts:35, 23-24` |
| **Video bitrate** | 800,000 bps (~800 kbps) | `useInterviewFlow.ts:123` |
| **Audio bitrate** | NOT SET (no audio track) | — |
| **Chunk interval** | 10,000 ms (10 seconds) | `useInterviewFlow.ts:122` |
| **user stopping share** | `videoTrack.onended` → toast error → `endInterview({ complete: false })` | `useScreenShare.ts:87-95, useInterviewFlow.ts:55-64` |

### System Captures

- **Screen only:** YES (video track from display, 15fps)
- **System audio:** NO (`audio: false`)
- **Microphone:** NO (microphone is on camera stream)
- **Camera:** NO (separate stream)

---

# 6. MEDIARECORDER IMPLEMENTATION

| Configuration | Camera | Screen |
|---|---|---|
| **Constructor** | `new MediaRecorder(streamRef, recorderConfigRef.current)` | Same |
| **MIME type (primary)** | `video/webm;codecs=vp9,opus` | `video/webm;codecs=vp9` |
| **MIME fallbacks** | vp8,opus → vp9 → vp8 → webm → "" | vp8 → webm → "" |
| **videoBitsPerSecond** | 1,500,000 | 800,000 |
| **audioBitsPerSecond** | 128,000 | Not set |
| **timeslice** | NOT USED (manual setTimeout for 10s chunks) | NOT USED |
| **ondataavailable** | `enqueueChunk(event.data)` if `event.data.size > 0` | Same |
| **onstart** | NOT HANDLED | NOT HANDLED |
| **onstop** | `recordNextChunk()` if active & not stopping | Same |
| **onerror** | `console.error` | `console.error` |

Both recorders create a **new MediaRecorder instance for every 10-second chunk**. This is intentional: the previous recorder's `onstop` callback triggers `recordNextChunk()`, creating a fresh recorder for the next interval.

---

# 7. CHUNK GENERATION

Chunks use a **manual chunk boundary approach** instead of MediaRecorder's built-in `timeslice`:

1. Create a new `MediaRecorder` without timeslice
2. Call `recorder.start()` (no timeslice argument)
3. After `chunkDuration` ms (10,000), call `recorder.stop()` via `setTimeout`
4. The `onstop` handler fires → `recordNextChunk()` starts next chunk

| Property | Value | Source |
|---|---|---|
| **Chunk interval** | 10,000 ms | `useInterviewChunkRecorder.ts:84` |
| **Chunk index** | Sequential integer starting at 1 | `useInterviewChunkRecorder.ts:97` |
| **Blob creation** | `new Blob([blob], { type: 'video/webm' })` if no type | `useInterviewChunkRecorder.ts:50-56` |
| **Duration** | `chunkDuration / 1000` = 10 seconds (fixed) | `useInterviewChunkRecorder.ts:151` |
| **Start timestamp** | `recordingStartedAtRef + (chunkIndex-1) * chunkDuration` | `useInterviewChunkRecorder.ts:139-142` |
| **Naming** | Frontend: `{mediaType}_chunk_{NNNNN}.webm`; Cloudinary: `{type}_chunk_{NNNNN}` | `candidateInterview.ts:102`, `candidateInterview.service.js:25` |

### Why Chunked Recording

1. **Memory pressure** — ~1-2 MB per chunk vs multi-GB for full interview
2. **Progressive upload** — chunks upload while recording continues
3. **Fault tolerance** — single chunk failure doesn't lose entire recording (3 retries)
4. **Cloudinary merge** — transformation-based concatenation works on uploaded chunks

---

# 8. CAMERA CHUNK LIFECYCLE

```
MediaRecorder ondataavailable
    → Guard: event.data.size === 0 → skip
    → enqueueChunk(event.data)
        → Compute startedAt timestamp
        → Push to uploadQueueRef: { blob, chunkIndex, startedAt, durationSeconds: 10, mediaType: "camera", retries: 0 }
        → setPendingUploads(queue.length)
        → chunkIndexRef += 1
        → processQueue()
            → Guard: isUploadingRef || !sessionUniqueId → return/retry
            → isUploadingRef = true
            → while queue not empty:
                → Dequeue first chunk
                → withChunkUploadLock(global serial lock)
                → uploadMediaChunk({ sessionUniqueId, file, mediaType, chunkIndex, durationSeconds, startedAt })
                    with 120s timeout race
                → Success → shift from queue; uploadedChunks++
                → Failure → retries++; if < 3: wait (retries*2000)ms; if >= 3: shift (dropped)
            → isUploadingRef = false
            → If queue not empty → processQueue() again
            → If stopped & queue empty → resolveStop()
```

---

# 9. SCREEN CHUNK LIFECYCLE

**Identical lifecycle** to camera chunks. Differences:

| Aspect | Camera | Screen |
|---|---|---|
| `mediaType` | `"camera"` | `"screen"` |
| `videoBitsPerSecond` | 1,500,000 | 800,000 |
| `audioBitsPerSecond` | 128,000 | Not set |
| MIME candidates | Include opus codecs | No opus codecs |
| Stream source | `getUserMedia` video+audio | `getDisplayMedia` video only |

Each media type has its own `useInterviewChunkRecorder` instance with separate queue.

---

# 10. CHUNK UPLOAD API

| Method | Endpoint | Media Type | Request | Response | Authentication |
|---|---|---|---|---|---|
| POST | `/candidate/interview/session/:sessionUniqueId/media/chunk` | Camera, Screen | Multipart form-data | `{ message, data: MediaChunkResponse }` (201) | Candidate JWT |

### Request Fields (multipart form-data)
```
mediaType: "camera" | "screen"
chunkIndex: number (string, integer >= 0)
duration: number (string, seconds)
startedAt: ISO 8601 string
file: binary blob (filename: {mediaType}_chunk_{NNNNN}.webm)
```

### Response (MediaChunkResponse)
```typescript
{ id: number; mediaType: "camera"|"screen"; chunkIndex: number;
  durationSeconds: number; url: string; size: number;
  format: string; alreadyUploaded: boolean; }
```

### Backend Processing

**Route:** `routes/candidateInterview.routes.js:42-48` → `preHandler: authenticateCandidate`
**Controller:** `controllers/candidateInterview.controller.js:81-136` — parse multipart, extract fields + buffer
**Service:** `services/candidateInterview.service.js:1455-1595`:
- Validate mediaType ∈ `["camera", "screen"]`
- Validate chunkIndex integer >= 0
- Validate durationSeconds finite > 0
- Validate MIME type ∈ `["video/webm", "video/mp4", "video/x-matroska", "application/octet-stream"]`
- Validate session ownership (`unique_id = ? AND candidate_id = ?`)
- Validate session status (`in_progress` not expired, or `completed`)
- **Duplicate check:** SELECT existing chunk by `(session_id, media_type, chunk_index)` → return existing with `alreadyUploaded: true`
- **Upload:** `persistInterviewMediaChunk()`:
  1. Cloudinary upload: folder `ai-interview/interviews/company_{id}/job_{id}/session_{unique_id}/{type}/`, public_id `{type}_chunk_{NNNNN}`, `resource_type: "video"`
  2. MySQL INSERT into `interview_media_chunks`
  3. On INSERT failure: `cloudinary.destroy(publicId)` orphan cleanup

---

# 11. FRONTEND CHUNK UPLOAD HOOK

| Property | Value |
|---|---|
| **Hook name** | `useInterviewChunkRecorder` |
| **File** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useInterviewChunkRecorder/useInterviewChunkRecorder.ts` |
| **Inputs** | `{ sessionUniqueId, mediaType, chunkDuration? (default: 10000), videoBitsPerSecond? (default: 1500000) }` |
| **Outputs** | `{ isRecording, isUploading, uploadedChunks, pendingUploads, start, stop, flushUploads }` |
| **Queue** | `uploadQueueRef` — array of `UploadChunk`; FIFO processing |
| **Retry** | Up to 3 retries (`MAX_UPLOAD_RETRIES`); wait `retries * 2000` ms between; permanent failure after 3 → chunk dropped |
| **Concurrency** | Sequential within media type queue; global lock across both media types |
| **Cleanup** | `stop()` flushes remaining uploads; `flushUploads()` waits for queue drain |

### State Table

| State | Purpose |
|---|---|
| `isActiveRef` | Whether recording should continue |
| `isRecording` | React state — recording active |
| `isUploading` | React state — currently uploading |
| `uploadedChunks` | Cumulative success count |
| `pendingUploads` | Current queue length |
| `uploadQueueRef` | Array of `UploadChunk` awaiting upload |
| `chunkIndexRef` | Next chunk index (monotonically increasing) |
| `recordingStartedAtRef` | Reference timestamp for computing chunk start times |
| `stoppingRef` | Whether stop has been requested |
| `recorderStoppedRef` | Whether current recorder has stopped |

---

# 12. UPLOAD QUEUE

Chunks are **queued immediately** on `ondataavailable` and processed **sequentially** within each media type. Camera and screen have separate queues but share a global serial lock.

```
Chunk generated (ondataavailable)
    ↓
enqueueChunk(blob) — push to uploadQueueRef[]
    ↓
processQueue() — if not already uploading
    ↓
Dequeue → withChunkUploadLock → uploadMediaChunk()
    ↓
Success → shift → next chunk
Failure → retry (3x backoff) → shift if permanently failed
    ↓
Queue empty + stopped → resolve stop promise
```

### Global Lock

**Source:** `chunkUploadLock.ts:1-12`

A singleton promise chain ensures only ONE chunk (camera or screen) uploads at any moment. Camera and screen chunks are interleaved in FIFO enqueue order.

---

# 13. RETRY / FAILURE HANDLING

| Failure | Behaviour | Recovery |
|---|---|---|
| **Upload network error** | `chunk.retries++` up to 3; wait `retries*2000`ms | Retries automatically; stays in queue |
| **Upload timeout (>120s)** | `Promise.race` rejects; treated as error | Same retry logic |
| **3 retries exhausted** | Chunk removed from queue; console error | Permanently lost; next chunk proceeds |
| **No session ID yet** | `processQueue` reschedules after 100ms | Automatic retry |
| **Browser refresh/close** | All in-memory state lost | No persistence; un-uploaded chunks lost |
| **Network recovers** | `processQueue` continues with next chunks | Automatic |
| **Server rejects chunk** | Treated as upload failure | Same retry logic |
| **Duplicate chunk** | Server returns `alreadyUploaded: true` | Treated as success |

---

# 14. CHUNK DATABASE TABLE

**Table:** `interview_media_chunks`

| Column | Purpose | Written When |
|---|---|---|
| `id` | Auto-increment PK | INSERT |
| `session_id` | FK to `interview_sessions.id` | INSERT |
| `media_type` | `'camera'` or `'screen'` | INSERT |
| `chunk_index` | Sequential chunk number | INSERT |
| `cloudinary_public_id` | Full Cloudinary public ID path | INSERT |
| `cloudinary_secure_url` | Cloudinary secure URL | INSERT |
| `mime_type` | Normalized MIME (e.g., `video/webm`) | INSERT |
| `size_bytes` | File size in bytes | INSERT |
| `duration_seconds` | Chunk duration in seconds | INSERT |
| `started_at` | Timestamp when chunk recording started | INSERT |
| `ended_at` | Computed: `started_at + duration_seconds*1000` | INSERT |
| `status` | Always `'uploaded'` | INSERT |
| `created_at` | Auto timestamp | INSERT |

**Source:** `candidateInterview.service.js:35-68` — INSERT query with all 11 columns.

**Cleanup:** `DELETE FROM interview_media_chunks WHERE session_id = ? AND media_type = ? AND status = 'uploaded'` after merge success.

---

# 15. MEDIA TYPE SYSTEM

| Media Type | Value | Source | Meaning |
|---|---|---|---|
| Camera | `"camera"` | `types.ts:1` — `MediaType` type definition | Candidate webcam video + microphone audio |
| Screen | `"screen"` | `types.ts:1` — `MediaType` type definition | Candidate screen share (display capture, no audio) |

Backend validates: `if (!["camera", "screen"].includes(mediaType))` — `candidateInterview.service.js:1466`

---

# 16. CHUNK STATUS SYSTEM

Only **one** status value for individual chunks:

| Status | Meaning | Trigger | Next State |
|---|---|---|---|
| `'uploaded'` | Chunk successfully stored in Cloudinary + MySQL | After Cloudinary upload + MySQL INSERT success | DELETEd during merge cleanup (no status transition) |

No `pending`, `failed`, or `processing` status for individual chunks. Failed uploads are handled in-memory via retries and never persisted.

---

# 17. CLOUDINARY INTEGRATION

**Plugin:** `apps/backend/plugins/cloudinary.plugin.js` | **SDK:** `cloudinary` v2

| Setting | Source |
|---|---|
| **Cloud name** | `app.config.CLOUDINARY_CLOUD_NAME` (env var) |
| **API key** | `app.config.CLOUDINARY_API_KEY` (env var) |
| **API secret** | `app.config.CLOUDINARY_API_SECRET` (env var) |
| **Upload method** | `cloudinary.uploader.upload_stream()` (Promise-wrapped) |
| **Folder prefix** | `ai-interview/` (all uploads) |
| **Signing** | Server-side SDK auto-signs with API secret |

### Decorated Methods on `app.cloudinary`

| Method | Purpose |
|---|---|
| `upload(buffer, folder, options)` | Upload buffer with resource_type, public_id, eager options |
| `update(buffer, publicId, options)` | Overwrite existing asset |
| `destroy(publicId, resource_type)` | Delete asset |
| `concatenateVideos(chunkPublicIds, folder, options)` | Merge multiple video chunks (batched, max 15/pass) |
| `uploadFromUrl(sourceUrl, folder, options)` | Upload from transformation URL |
| `buildConcatenateUrl(chunkPublicIds, options)` | Build splice-based concatenation URL |

### Build Result
```javascript
{ public_id, url (secure_url), optimized_url (H.264/AAC MP4),
  stream_url (HLS .m3u8), thumbnail_url (JPG 400x225),
  filename, resource_type, format, size, duration, processing_status }
```

---

# 18. CLOUDINARY CHUNK STORAGE

### Folder Structure
```
ai-interview/
  interviews/
    company_{company_id}/
      job_{job_id}/
        session_{session_unique_id}/
          camera/
            camera_chunk_00001
            camera_chunk_00002
            ...
            camera_final          (after merge)
          screen/
            screen_chunk_00001
            screen_chunk_00002
            ...
            screen_final          (after merge)
```

### Naming Convention
- **Chunk public ID:** `{camera|screen}_chunk_{NNNNN}` (5-digit zero-padded index)
- **Final public ID:** `{camera|screen}_final`
- **Intermediate merge temp:** `{type}_final_tmp_{pass}_{batchIdx}`

These public IDs are relative to the folder path. The full Cloudinary public_id stored in MySQL includes the full path, e.g., `ai-interview/interviews/company_5/job_12/session_INT_1234567890/camera/camera_chunk_00001`.

---

# 19. DATABASE ↔ CLOUDINARY RELATIONSHIP

```
Cloudinary Asset
    ├── public_id → interview_media_chunks.cloudinary_public_id
    ├── secure_url → interview_media_chunks.cloudinary_secure_url
    └── session via interview_media_chunks.session_id → interview_sessions.id

After merge:
Cloudinary Merged Asset
    ├── public_id → interview_session_media.cloudinary_public_id
    ├── secure_url → interview_session_media.cloudinary_video_url
    ├── optimized MP4 URL → interview_session_media.cloudinary_optimized_video_url
    ├── HLS stream URL → interview_session_media.cloudinary_stream_url
    ├── thumbnail URL → interview_session_media.cloudinary_thumbnail_url
    └── duration → interview_session_media.duration_seconds
```

---

# 20. MEDIA MERGING / PROCESSING

**STATUS: IMPLEMENTED**

### Merge Flow

```
Interview Completion (POST /complete)
    ↓
scheduleInterviewMediaMerge(sessionId) [setImmediate]
    ↓
enqueueInterviewMediaMerge(sessionId)
    └── INSERT IGNORE INTO interview_session_media
            (session_id, media_type, merge_status)
            VALUES (?, 'camera', 'pending'), (?, 'screen', 'pending')
    ↓
mergeInterviewMedia(sessionId)
    └── FOR each pending/failed/processing media row:
            mergeSessionMediaType(session, media)
                ├── Claim: UPDATE merge_status = 'processing'
                ├── SELECT chunks ORDER BY chunk_index ASC
                ├── If 0 chunks: mark ready with NULL URLs
                ├── Cloudinary concatenateVideos(publicIds, folder, { public_id, eager_thumb })
                ├── UPDATE interview_session_media SET ready + all URLs
                └── cleanupMergedMediaChunks: DELETE chunks + destroy Cloudinary assets
```

### Background Poller

**Plugin:** `plugins/mediaMerge.plugin.js`
- Runs every 60 seconds
- Processes up to 5 pending sessions per tick
- Handles stuck `processing` statuses (>15 min stale)
- Runs on server startup via `onReady` hook

### Concatenation Method

`concatenateVideos()` in `cloudinary.plugin.js:248-318`:
- Uses Cloudinary `fl_splice` + `overlay` transformations
- Batched (max 15 chunks per pass) to avoid URL length limits
- Multi-pass merge for >15 chunks with intermediate temp assets
- Single chunk: re-uploads with final public_id
- Intermediate temp assets cleaned up after

---

# 21. MERGE ORDERING

Chunks are ordered by `chunk_index ASC`:

```sql
SELECT cloudinary_public_id, duration_seconds
FROM interview_media_chunks
WHERE session_id = ? AND media_type = ? AND status = 'uploaded'
ORDER BY chunk_index ASC
```

**Source:** `candidateInterview.service.js:1289-1299`

Ordering guaranteed by:
1. Monotonically increasing `chunk_index` on frontend (starts at 1)
2. `ORDER BY chunk_index ASC` in SQL
3. Sequential upload processing ensures correct index assignment

---

# 22. CAMERA FINAL VIDEO

```
Camera Chunks (chunk_index 1..N)
    ↓
mergeSessionMediaType (media_type = 'camera')
    ↓
Cloudinary concatenateVideos (public_id: 'camera_final')
    ↓
interview_session_media row (merge_status = 'ready'):
    ├── cloudinary_public_id: .../camera/camera_final
    ├── cloudinary_video_url: secure_url (raw)
    ├── cloudinary_optimized_video_url: H.264/AAC MP4, 1280×720
    ├── cloudinary_stream_url: HLS .m3u8 adaptive streaming
    ├── cloudinary_thumbnail_url: JPG 400×225 poster
    └── duration_seconds: sum of chunk durations
```

---

# 23. SCREEN FINAL VIDEO

Identical merge as camera, with `media_type = 'screen'` and `public_id: 'screen_final'`. All same fields populated in `interview_session_media`.

---

# 24. INTERVIEW SESSION MEDIA TABLE

**Table:** `interview_session_media`

| Column | Meaning | Written At |
|---|---|---|
| `id` | Auto-increment PK | INSERT |
| `session_id` | FK to `interview_sessions.id` | INSERT |
| `media_type` | `'camera'` or `'screen'` | INSERT |
| `merge_status` | `'pending'`, `'processing'`, `'ready'`, or `'failed'` | INSERT then UPDATE |
| `cloudinary_public_id` | Final merged video public ID | UPDATE on success |
| `cloudinary_video_url` | Final video URL (raw) | UPDATE on success |
| `cloudinary_optimized_video_url` | H.264/AAC MP4 optimized URL | UPDATE on success |
| `cloudinary_stream_url` | HLS streaming URL (.m3u8) | UPDATE on success |
| `cloudinary_thumbnail_url` | JPG poster thumbnail URL | UPDATE on success |
| `duration_seconds` | Total duration of final video | UPDATE on success |
| `error_message` | Error description if merge failed | UPDATE on failure |
| `created_at` | Auto timestamp | INSERT |
| `updated_at` | Auto timestamp on update | UPDATE |

**Verified queries:**
- INSERT: `INSERT IGNORE INTO interview_session_media (session_id, media_type, merge_status) VALUES (?, 'camera', 'pending'), (?, 'screen', 'pending')` — `candidateInterview.service.js:1217-1224`
- UPDATE success: SET all URL fields + `merge_status = 'ready'` — `candidateInterview.service.js:1350-1373`
- UPDATE failure: `SET merge_status = 'failed', error_message = ?` — `candidateInterview.service.js:1405-1412`
- SELECT: All columns read for company attempt detail — `invitation.service.js:531-548`

---

# 25. MEDIA PROCESSING STATUS

| Status | Meaning |
|---|---|
| `'pending'` | Merge enqueued, not yet started |
| `'processing'` | Merge currently in progress |
| `'ready'` | Merge completed; all URLs populated |
| `'failed'` | Merge failed; error_message populated |

### State Machine

```
INSERT (pending, camera + screen)
    ↓
UPDATE (processing) — claimed by merge worker
    ↓
    ├── Success → UPDATE (ready) — all URL fields set
    └── Failure → UPDATE (failed) — error_message set

Background Poller retries: pending, failed, stale processing (>15 min)
```

---

# 26. RECORDING STOP FLOW

### Normal Outro-Based Completion

```
1. Candidate answers final question
2. Backend returns completed=true + outro question/text
3. Frontend: pendingCompletion=true, outro set
4. Outro TTS audio plays
5. Audio onEnded handler [useInterviewFlow.ts:67-101]:
    ├── Check: pendingCompletion AND question.type === 'outro' AND session.uniqueId
    ├── Wait 1000ms (OUTRO_COMPLETION_DELAY_MS)
    ├── Promise.all([cameraChunkRecorder.stop(), screenChunkRecorder.stop()])
    ├── screenShare.stop()
    ├── interview.stopStreams()
    ├── completeInterviewApi({ sessionUniqueId })
    │       → POST /complete → Gemini result → transaction → schedule merge
    ├── interview.finishInterview()
    └── router.replace('/candidate/interviews/thank-you')
```

**Recording stop** (`cameraChunkRecorder.stop()`, `screenChunkRecorder.stop()`) happens BEFORE `completeInterviewApi()`.

---

# 27. MANUAL END / EARLY EXIT

**IMPLEMENTED** — "End interview" button in header → `actions.endInterview()`:

```
endInterview({ complete: true, navigate: true }) [useInterviewFlow.ts:466-526]
    ├── Guard: endingRef (prevents double-execution)
    ├── stopAudio(), resetRecording(), cleanup(), sttStop(), sttReset()
    ├── Promise.all([cameraChunkRecorder.stop(), screenChunkRecorder.stop()])
    ├── screenShare.stop(), stopInterview()
    ├── If complete && sessionUniqueId: completeInterviewApi() → triggers merge
    └── If navigate: router.replace('/candidate/interviews/thank-you')
```

---

# 28. BROWSER REFRESH / TAB CLOSE

| Event | Behaviour |
|---|---|
| **Browser refresh** | React unmount → recorders stop via `stop()` → chunks flushed → screen share killed → stream cleanup. Interview session left `in_progress` (no complete API call). Merge NOT triggered. |
| **Tab close** | Same as refresh. `beforeunload` NOT handled. Last chunks may be lost. |
| **Tab change** | No `visibilitychange` handler. Recording continues in background. |
| **Browser crash** | All in-memory state lost. All queued chunks lost. Session remains `in_progress`. |
| **Internet disconnect** | MediaRecorder continues locally. Chunks accumulate. Uploads fail with 3 retries per chunk. Recovery automatic when internet returns. Chunks lost if page closes before recovery. |
| **Camera disconnected** | `assertStreamIsRecordable` fails on next `recordNextChunk()` → `isActiveRef = false` → recording stops silently. No user notification. |
| **Screen sharing stopped** | `videoTrack.onended` → toast error → `endInterview({ complete: false, navigate: false })` — interview ends WITHOUT completion/merge. |

**NOT IMPLEMENTED:** `beforeunload` handler, `visibilitychange` handler, local persistence of chunks, session recovery, `navigator.onLine` monitoring in chunk uploader, camera track-ended handler.

---

# 29. SCREEN-SHARE STOP EVENT

When candidate clicks "Stop sharing" in browser native UI:

```
videoTrack.onended fires [useScreenShare.ts:87-95]
    → streamRef cleared, isSharing = false
    → onEnded callback [useInterviewFlow.ts:55-64]:
        → toast.error("Screen sharing has stopped.")
        → endInterview({ complete: false, navigate: false })
            → Stops all recording, audio, STT
            → Does NOT call completeInterviewApi
            → Does NOT navigate
            → Candidate left on frozen record page
```

No recovery path — candidate must manually navigate away.

---

# 30. CAMERA DISCONNECT

**NOT VERIFIED** — No `track.onended` handler on camera MediaStream tracks.

When camera track ends: `assertStreamIsRecordable()` at start of `recordNextChunk()` detects `readyState !== "live"` → `isActiveRef.current = false` → recording stops silently. No error message to user.

---

# 31. MICROPHONE DISCONNECT

**NOT VERIFIED** — No `track.onended` handler on audio tracks.

When microphone unavailable: Audio track ends silently. `getMimeTypeCandidates()` detects no audio tracks → uses video-only MIME types (same as screen). Recording continues with video only. STT gets silence → no transcript.

---

# 32. NETWORK DISCONNECT

```
Network down → MediaRecorder continues locally
    → Chunks continue every 10s, accumulate in memory
    → Uploads fail → 3 retries per chunk (2s/4s/6s backoff)
    → After 3 failures: chunk permanently dropped
    → If network recovers during retries: upload succeeds, queue continues
    → If browser closes during offline: all accumulated chunks lost
```

No `navigator.onLine` awareness in chunk uploader. No local persistence backup.

---

# 33. MEDIA CLEANUP

| Resource | Created By | Cleanup | Trigger |
|---|---|---|---|
| Camera MediaStream | `useInterview.startCamera()` | `stopStreams()` — `track.stop()` on all tracks | Component unmount, stop, fail |
| Screen MediaStream | `useScreenShare.start()` | `stop()` — `track.stop()` on all tracks | Component unmount, end, fail |
| Camera MediaRecorder (per chunk) | `recordNextChunk()` | `MediaRecorder.stop()` via setTimeout | Every 10s; `stop()` on end |
| Screen MediaRecorder (per chunk) | `recordNextChunk()` | Same as camera | Same |
| AudioContext (mic analysis) | `startMicAnalysis()` | `stopMicAnalysis()` — cancelAnimationFrame, disconnect, close | Stream change, cleanup |
| AudioContext (STT) | `useElevenLabsSTT.startTap()` | `stopTap()` — disconnect nodes, close context | STT stop, unmount |
| Object URL (TTS) | `URL.createObjectURL()` | `URL.revokeObjectURL()` | `stopAudio()`, next question |
| IndexedDB (TTS cache) | `saveCachedAudio()` | `removeCachedAudio()`, `clearAudioCache()` | Manual only |
| HTMLVideoElement srcObject | useEffect in `useInterview` | Set to `null` in `stopStreams()` | Stream stop, unmount |
| Event listeners | `devicechange`, `online`, `offline` | `removeEventListener` in cleanup | Component unmount |
| Cloudinary chunk assets | Upload during interview | `destroy(publicId)` + DELETE SQL | After merge success |

---

# 34. LOCAL STORAGE / INDEXEDDB

### Recording Media (Chunks)

**NOT IMPLEMENTED** — No local storage of recording chunks. Chunks exist only in JavaScript memory (`uploadQueueRef` array of Blobs). Browser close/refresh → all un-uploaded chunks permanently lost.

### Question Audio Cache (TTS)

**IMPLEMENTED** — IndexedDB for TTS question audio.

**Source:** `apps/frontend/src/utils/audio-cache.ts`

| Property | Value |
|---|---|
| Database name | `ai-interview` |
| Object store | `question-audio` |
| Key | `questionUniqueId` |
| Environment | **Development only** (`NODE_ENV === 'development'`) |
| Operations | `getCachedAudio`, `saveCachedAudio`, `removeCachedAudio`, `clearAudioCache` |

This caches **TTS question audio** (not recording chunks). In production, `getDb()` returns `null` — no caching.

---

# 35. AUDIO / TTS MEDIA

| Property | Value |
|---|---|
| **Provider** | ElevenLabs (`app.elevenLabsService.textToSpeech()`) |
| **Format** | `audio/mpeg` (Content-Type header) |
| **Cloudinary** | NOT stored in Cloudinary; generated on-the-fly |
| **Frontend cache** | IndexedDB (dev only), in-memory Blob URL |
| **Playback** | Hidden `<audio>` element with Blob URL |
| **In recorded video?** | NOT directly injected; may be ambiently picked up by microphone |

---

# 36. RECORDING VS ANSWER AUDIO

| Media | Purpose | Recorder | Storage | Database |
|---|---|---|---|---|
| **A. Camera recording** | Continuous webcam video + mic audio throughout interview | `useInterviewChunkRecorder` (mediaType: "camera") — new MR per 10s, video+audio | Cloudinary (chunks → merged) | `interview_media_chunks` → `interview_session_media` |
| **B. Screen recording** | Continuous screen capture throughout interview | `useInterviewChunkRecorder` (mediaType: "screen") — new MR per 10s, video only | Cloudinary (chunks → merged) | `interview_media_chunks` → `interview_session_media` |
| **C. Answer audio recording** | Ephemeral audio-only per question for STT | `useCandidateRecorder` → `useMediaRecorderCore` with `mode: "audio"` — single MR per answer | In-memory → STT only; NOT stored as media | Transcript in `interview_answers.transcript` |
| **D. TTS question audio** | AI interviewer reading questions | ElevenLabs TTS → IndexedDB → Blob URL → `<audio>` | IndexedDB (dev only) | NOT stored |

Answer audio (C) is ephemeral — used only for STT transcription. Camera recording (A) captures microphone audio continuously, so candidate voice IS in the final video.

---

# 37. MEDIA SECURITY

| Control | Implemented? | Source |
|---|---|---|
| Candidate JWT authentication | YES | `middleware.js:4-25` — `authenticateCandidate` preHandler |
| Session ownership | YES | `candidateInterview.service.js:1523-1528` — `unique_id = ? AND candidate_id = ?` |
| Media type validation | YES | `candidateInterview.service.js:1466-1470` |
| Chunk index validation | YES | `candidateInterview.service.js:1472-1476` |
| MIME validation | YES | `candidateInterview.service.js:1484-1500` |
| Session status check | YES | `candidateInterview.service.js:1541-1549` |
| File size max cap | NO explicit max | Controller checks buffer non-empty only |
| Cloudinary server-side signing | YES | SDK auto-signs with API secret |
| Signed/token URLs | NOT USED | URLs are public (secure_url only) |
| Duplicate chunk prevention | YES | Application-level check returns existing record |

---

# 38. FILE VALIDATION

| Validation | Implemented? | Source | Behaviour |
|---|---|---|---|
| MIME type | YES | `candidateInterview.service.js:1484-1500` | Allowlist: webm, mp4, matroska, octet-stream; 400 on reject |
| File size | PARTIAL | Controller: buffer length check only | Empty rejected (400); no max cap |
| media_type | YES | `candidateInterview.service.js:1466-1470` | Must be "camera" or "screen"; 400 |
| chunk_index | YES | `candidateInterview.service.js:1472-1476` | Integer >= 0; 400 |
| duration | YES | `candidateInterview.service.js:1478-1482` | Finite > 0; 400 |
| session existence | YES | `candidateInterview.service.js:1534-1539` | 404 if not found |
| candidate ownership | YES | `candidateInterview.service.js:1523-1528` | Query ensures candidate_id match |
| session active | YES | `candidateInterview.service.js:1541-1549` | Only in_progress (not expired) and completed |
| duplicate chunk | YES | `candidateInterview.service.js:1551-1580` | Returns existing record |

---

# 39. DUPLICATE CHUNK HANDLING

**IMPLEMENTED** — Application-level check at `candidateInterview.service.js:1551-1580`:

```javascript
SELECT id, cloudinary_public_id, cloudinary_secure_url, duration_seconds
FROM interview_media_chunks
WHERE session_id = ? AND media_type = ? AND chunk_index = ?
LIMIT 1
```

If exists → returns existing record with `alreadyUploaded: true`. No re-upload. No error.

**Note:** No database UNIQUE constraint verified on `(session_id, media_type, chunk_index)`.

---

# 40. CONCURRENT UPLOADS

Camera and screen uploads are **globally serialized** via `chunkUploadLock.ts`:

```typescript
let uploadChain = Promise.resolve();
export const withChunkUploadLock = <T>(task: () => Promise<T>) => {
    const run = uploadChain.then(task, task);
    uploadChain = run.then(() => undefined, () => undefined);
    return run;
};
```

Only ONE chunk (camera OR screen) uploads at any moment. Interleaved in FIFO order of enqueue.

---

# 41. PERFORMANCE

### Implemented Optimizations

- **10-second chunking** — ~1-2 MB per chunk vs multi-GB full video
- **Sequential upload** — prevents network/backend overload
- **Cloudinary CDN** — fast global delivery
- **Cloudinary transformations** — optimized MP4 (H.264/AAC), HLS streaming, thumbnail generation
- **Background merge** — candidate doesn't wait
- **Stale processing recovery** — poller retries stuck merges
- **IndexedDB TTS cache** — (dev only) eliminates repeated TTS generation

### NOT IMPLEMENTED (Potential Improvements)

- Parallel camera+screen uploads
- Adaptive chunk intervals
- Client-side video compression
- Web Worker upload processing
- Progressive merge

---

# 42. DATABASE TRANSACTIONS

| Operation | Transaction? | Source |
|---|---|---|
| Session creation | YES (BEGIN → COMMIT/ROLLBACK) | `candidateInterview.service.js:171-460` |
| Answer + next question | YES (BEGIN → COMMIT/ROLLBACK) | `candidateInterview.service.js:962-1017` |
| Interview completion | YES (BEGIN → COMMIT/ROLLBACK) | `candidateInterview.service.js:1145-1208` |
| Session expiry | YES (BEGIN → COMMIT/ROLLBACK) | `candidateInterview.service.js:1611-1644` |
| **Chunk upload** | **NO** — compensation pattern (Cloudinary destroy on INSERT fail) | `candidateInterview.service.js:90-101` |
| **Media merge** | **NO** — multi-step across Cloudinary + MySQL | `candidateInterview.service.js:1273-1423` |

---

# 43. API ENDPOINT REFERENCE

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| POST | `/candidate/interview/:inviteUniqueId/start` | Create interview session | Candidate JWT |
| GET | `/candidate/interview/session/:sessionUniqueId/question/:questionUniqueId/audio` | TTS question audio | Candidate JWT |
| GET | `/candidate/interview/session/:sessionUniqueId/stt-token` | STT auth token | Candidate JWT |
| POST | `/candidate/interview/session/:sessionUniqueId/answer` | Submit answer transcript | Candidate JWT |
| POST | `/candidate/interview/session/:sessionUniqueId/media/chunk` | Upload recording chunk | Candidate JWT |
| POST | `/candidate/interview/:sessionUniqueId/complete` | Complete interview + trigger merge | Candidate JWT |

---

# 44. BACKEND ARCHITECTURE — Upload Trace

```
Route: POST /candidate/interview/session/:sessionUniqueId/media/chunk
  [routes/candidateInterview.routes.js:42-48]
    │
    ├── preHandler: authenticateCandidate [middleware.js:4-25]
    │       └── JWT verify → fetch candidate → req.user = candidate
    │
    └── Controller: uploadMediaChunk [controllers/candidateInterview.controller.js:81-136]
            │
            ├── Parse multipart (req.parts()) → fields + file buffer
            └── Service: uploadMediaChunk [services/candidateInterview.service.js:1455-1595]
                    │
                    ├── Validate mediaType, chunkIndex, duration, MIME
                    ├── SELECT session (unique_id + candidate_id) → validate
                    ├── Check duplicate chunk → return existing if found
                    └── persistInterviewMediaChunk [service.js:6-102]
                            ├── Cloudinary: upload(buffer, folder, { resource_type: 'video', public_id, overwrite: false })
                            │       [plugins/cloudinary.plugin.js:140-155]
                            ├── MySQL: INSERT INTO interview_media_chunks (11 columns)
                            └── ON FAILURE: cloudinary.destroy(publicId) [orphan cleanup]
```

---

# 45. DATABASE OPERATIONS

| Operation | Table | Query Purpose | Trigger |
|---|---|---|---|
| INSERT | `interview_media_chunks` | Store chunk metadata | Each upload |
| SELECT | `interview_media_chunks` | Check duplicate | Before each upload |
| SELECT | `interview_media_chunks` | Fetch chunks for merge (ORDER BY chunk_index) | During merge |
| DELETE | `interview_media_chunks` | Cleanup after merge | After merge success |
| INSERT IGNORE | `interview_session_media` | Enqueue merge (camera + screen) | After completion |
| SELECT | `interview_session_media` | Find pending/failed merges | Poller, merge worker |
| UPDATE | `interview_session_media` | Claim (processing) + set result (ready/failed) | Merge start/end |

---

# 46. COMPLETE MEDIA DATA FLOW (Verified)

```
Candidate Browser
    ├── Camera MediaStream (getUserMedia) + Screen MediaStream (getDisplayMedia)
    ├── useInterviewChunkRecorder (camera) + useInterviewChunkRecorder (screen)
    ├── MediaRecorder (new per 10s chunk) → Blob → enqueueChunk
    ├── Upload Queue (separate per media type, global serial lock)
    └── POST /candidate/interview/session/{id}/media/chunk
            ↓
Fastify Backend (authenticateCandidate → controller → service)
    ├── Validation: mediaType, chunkIndex, duration, MIME, session ownership
    ├── Duplicate detection
    ├── Cloudinary Upload: folder ai-interview/interviews/company_{id}/job_{id}/session_{unique_id}/{type}/
    └── MySQL INSERT: interview_media_chunks (status: 'uploaded')
            ↓
Interview Completion
    ├── POST /complete → Gemini result → transaction (result + session status)
    ├── scheduleInterviewMediaMerge (setImmediate)
    ├── INSERT IGNORE interview_session_media (pending, camera + screen)
    ├── mergeSessionMediaType per type:
    │       ├── SELECT chunks ORDER BY chunk_index ASC
    │       ├── Cloudinary concatenateVideos (batched splice)
    │       ├── UPDATE interview_session_media (ready + all URLs)
    │       └── Cleanup: DELETE chunks + destroy Cloudinary assets
    └── Background Poller (60s interval, 5/tick, stale recovery)
            ↓
Final Media: interview_session_media rows with merge_status='ready'
    ├── cloudinary_video_url (raw WebM)
    ├── cloudinary_optimized_video_url (H.264/AAC MP4)
    ├── cloudinary_stream_url (HLS .m3u8)
    ├── cloudinary_thumbnail_url (JPG poster)
    └── duration_seconds
```

---

# 47. CAMERA + SCREEN COMPARISON

| Feature | Camera | Screen |
|---|---|---|
| **Capture API** | `getUserMedia()` | `getDisplayMedia()` |
| **MediaStream** | video + audio | video only |
| **MediaRecorder** | per 10s chunk | per 10s chunk |
| **videoBitsPerSecond** | 1,500,000 | 800,000 |
| **audioBitsPerSecond** | 128,000 | Not set |
| **MIME primary** | `video/webm;codecs=vp9,opus` | `video/webm;codecs=vp9` |
| **Chunking** | 10s intervals | 10s intervals |
| **Upload API** | Same endpoint | Same endpoint |
| **Cloudinary folder** | `.../{session}/camera/` | `.../{session}/screen/` |
| **Public ID** | `camera_chunk_{NNNNN}` | `screen_chunk_{NNNNN}` |
| **Database** | Same table, same columns | Same table, same columns |
| **Final Media** | `camera_final` | `screen_final` |
| **Cleanup** | Same process | Same process |
| **Error Handling** | retries, same logic | retries, same logic |
| **Display surface validation** | N/A | Enforces `displaySurface === 'monitor'` |
| **User stop event** | NOT HANDLED | Handled via `track.onended` |

---

# 48. MEDIA DATABASE RELATIONSHIP DIAGRAM

```
interview_sessions
    │
    ├── 1:N ── interview_media_chunks
    │              ├── media_type: 'camera' chunks
    │              └── media_type: 'screen' chunks
    │
    └── 1:N ── interview_session_media
                   ├── media_type: 'camera' (merge_status, final URLs, duration)
                   └── media_type: 'screen' (merge_status, final URLs, duration)

interview_sessions
    │
    ├── 1:N ── interview_questions (including outro)
    │
    └── 1:N ── interview_answers (transcripts, scores)

interview_sessions
    │
    └── 1:1 ── interview_results (Gemini evaluation)
```

---

# 49. FIGURE / SCREENSHOT RECOMMENDATIONS

| # | Screenshot | Feature Demonstrated | Academic Value |
|---|---|---|---|
| 1 | Device check page with camera preview | Camera + microphone selection, mic level meter, internet check | Pre-recording setup flow |
| 2 | Record page: AI interviewer + camera + question card | Camera video feed, REC indicator, interview UI | Full recording in progress |
| 3 | Screen share browser prompt | `getDisplayMedia` API in action, display surface selection | Screen capture initiation |
| 4 | Browser DevTools Network tab showing chunk uploads | Sequential POST /media/chunk requests, FormData payloads | Upload pattern visualization |
| 5 | Browser DevTools: MediaRecorder mimeType | WebM codec configuration, bitrate | Technical configuration proof |
| 6 | Cloudinary dashboard: chunk assets in folder | Folder structure, chunk naming convention | Cloud storage organization |
| 7 | Cloudinary dashboard: final merged video | Merged asset with derived resources (MP4, HLS, thumbnail) | Merge output |
| 8 | MySQL: interview_media_chunks table rows | Chunk metadata, cloudinary_public_id, URLs | Database metadata model |
| 9 | MySQL: interview_session_media table rows | merge_status transitions, final URLs | Final media metadata |
| 10 | Interview completion → Thank you page | End-to-end flow completion | User experience |
| 11 | Chrome console logs: chunk upload sequence | `[Recorder:camera] Chunk N queued` logs | Debug/instrumentation |
| 12 | Screen share stop browser dialog | Native browser control, track end event | Edge case handling |

---

# 50. REPORT-WORTHY TECHNICAL POINTS

1. **Browser-native MediaRecorder API** — Leverages WebRTC/MediaStream standard APIs without plugins
2. **Dual-stream architecture** — Separate camera and screen capture with independent chunk recorders
3. **Novel chunking strategy** — New `MediaRecorder` per 10-second interval (vs traditional `timeslice`) for clean chunk boundaries
4. **Asynchronous upload pipeline** — Chunks generated and uploaded concurrently with live recording
5. **Global serial upload lock** — Promise-chain pattern ensures ordered Cloudinary operations
6. **Cloudinary transformation-based merge** — `fl_splice` + `overlay` transformations concatenate chunks server-side without FFmpeg
7. **Multi-pass batch merge** — Batched concatenation (max 15/pass) avoids URL length limitations
8. **HLS adaptive streaming output** — Final videos served as .m3u8 streams for efficient playback
9. **Optimized MP4 generation** — H.264/AAC transcoded outputs via Cloudinary URL transformations
10. **Compensation-based chunk upload** — Cloudinary orphan cleanup on MySQL INSERT failure (non-transactional)
11. **Background merge with self-healing** — Poller retries pending/failed/stale merges every 60s
12. **Duplicate chunk idempotency** — Application-level deduplication prevents redundant Cloudinary uploads
13. **Metadata separation** — Binary media in Cloudinary, metadata in MySQL; no BLOBs in database
14. **Session-scoped folder isolation** — Cloudinary folder per session/type for organizational clarity
15. **Resource cleanup** — Individual chunks destroyed after successful merge
16. **Graceful screen-share stop handling** — Track ended event triggers controlled shutdown
17. **Retry with backoff** — 3 retries per chunk with linear backoff (2s/4s/6s)

---

# 51. PERFORMANCE AND SCALABILITY ANALYSIS

### Implemented Optimizations

| Optimization | Description |
|---|---|
| **Chunked uploads** | 10s chunks (~1-2 MB each) keep browser memory low; without chunking, 1-hour interview would require multi-GB blob in memory |
| **Progressive upload** | Candidate doesn't wait for large upload at end; chunks trickle throughout interview |
| **Cloudinary offloading** | Media storage and transformation moved to CDN; server only handles metadata |
| **DB metadata separation** | MySQL stores only URLs/pointers, not binary blobs |
| **HLS streaming** | Adaptive bitrate delivery for final videos |
| **Background processing** | Merge happens asynchronously; no impact on candidate experience |

### Potential Bottlenecks

| Bottleneck | Description |
|---|---|
| **Global upload serialization** | Only one chunk uploads at a time; with dual-stream, 20s generates 2 chunks but only 1 uploads simultaneously |
| **In-memory queue only** | No persistent queue; crash/refresh loses all un-uploaded chunks |
| **Retry cap (3)** | After 3 failures, chunk is lost permanently; no dead-letter queue |
| **No client-side compression** | Raw WebM chunks uploaded without size optimization |

### Scalability Notes

- Cloudinary handles concurrent uploads independently
- Background poller limits to 5 merge sessions per tick to control load
- Each interview = 2 queue instances (camera + screen); memory grows with chunk accumulation
- Long interviews (60 min) = ~360 camera chunks + ~360 screen chunks = ~720 chunk records per interview

---

# 52. LIMITATIONS

1. **No offline buffer persistence** — Chunks live only in JS memory; browser close loses all un-uploaded data
2. **Global upload lock** — Only one chunk (any type) uploads at a time; dual-stream benefit not fully realized
3. **No persistent retry** — After 3 retries, chunk permanently lost; no dead-letter mechanism
4. **No camera track-ended handler** — Camera disconnect silently stops recording without user notification
5. **Screen-share stop is destructive** — Ends entire interview instead of allowing resume
6. **No `beforeunload` warning** — Tab/browser close loses recording progress without confirmation
7. **No upload size cap** — No upper limit on chunk file size; could allow oversized single chunks
8. **No merge progress visibility** — Candidate/company cannot see merge status in real-time
9. **No database UNIQUE constraint on chunks** — Relies solely on application-level duplicate check
10. **No partial merge capability** — If some chunks are missing, final video has gaps
11. **IndexedDB TTS cache dev-only** — Production always re-fetches TTS audio
12. **No adaptive quality** — Fixed bitrate regardless of network conditions
13. **Merge depends on all chunks uploaded** — If chunks were lost (retry exhaustion), final video incomplete
14. **No media retention policy** — Chunk and final media Cloudinary assets are never automatically aged/deleted

---

# 53. BUGS / INCONSISTENCIES

| Issue | Source | Impact | Severity |
|---|---|---|---|
| **No camera track ended handler** | `useInterview.ts` — tracks created without `onended` listener | Camera disconnect stops recording silently; user not notified | Medium |
| **Global upload lock serializes camera + screen** | `chunkUploadLock.ts` — singleton promise chain | Dual-stream parallelism wasted; upload time doubled | Medium |
| **Screen-share stop destroys entire interview** | `useScreenShare.ts:87-95` → `useInterviewFlow.ts:55-64` | Accidental stop-share click loses interview; no recovery | High |
| **No `beforeunload` handler** | `record/page.tsx` | Tab close loses all un-uploaded chunks without warning | Medium |
| **Answer audio recording not separated from camera stream** | `useCandidateRecorder` taps `cameraStreamRef` | Answer audio recorder uses camera stream ref, not its own stream; dependency coupling | Low |
| **Elapsed timer interval not explicitly cleaned up** | `useInterview.ts:191` — `setInterval` returns cleanup but only runs on deps change | Potential memory leak on Fast Refresh during development | Low |
| **No unique constraint on `(session_id, media_type, chunk_index)`** | `interview_media_chunks` table | Duplicate prevention relies solely on application check; race condition possible | Low |
| **Stale `processing` merge recovery at 15 min** | `candidateInterview.service.js:1433` | Long merge operations could be incorrectly re-triggered | Low |
| **Cloudinary chunk upload uses `overwrite: false` but no unique constraint in DB** | `cloudinary.plugin.js` + `candidateInterview.service.js` | If application duplicate check misses, Cloudinary refuses overwrite but error handling unclear | Low |

---

# 54. VERIFIED FEATURES

1. **Camera recording via `getUserMedia`** — `useInterview.ts:78`
2. **Screen recording via `getDisplayMedia`** — `useScreenShare.ts:61`
3. **Display surface validation (monitor-only)** — `useScreenShare.ts:79-84`
4. **10-second chunk generation with new MediaRecorder per chunk** — `useInterviewChunkRecorder.ts:327-379`
5. **Camera MIME: vp9+opus with fallback chain** — `useInterviewChunkRecorder.ts:19-36`
6. **Screen MIME: vp9 only (no audio codec)** — `useInterviewChunkRecorder.ts:35,23-24`
7. **Camera: 1.5 Mbps video + 128 kbps audio** — `useInterviewChunkRecorder.ts:70-75`
8. **Screen: 800 kbps video (no audio)** — `useInterviewFlow.ts:123`
9. **Sequential upload queue with FIFO ordering** — `useInterviewChunkRecorder.ts:188-290`
10. **Retry with backoff (3 retries, retries*2s delay)** — `useInterviewChunkRecorder.ts:252-275`
11. **Global serial upload lock** — `chunkUploadLock.ts:1-12`
12. **Multipart chunk upload API** — `routes/candidateInterview.routes.js:42-48`
13. **Candidate JWT auth on all media endpoints** — `middleware.js:4-25`
14. **Session ownership validation** — `candidateInterview.service.js:1523-1528`
15. **Media type validation (camera|screen)** — `candidateInterview.service.js:1466-1470`
16. **MIME type allowlist** — `candidateInterview.service.js:1484-1500`
17. **Duplicate chunk detection** — `candidateInterview.service.js:1551-1580`
18. **Cloudinary chunk upload with folder isolation** — `candidateInterview.service.js:17-32`
19. **MySQL chunk metadata persistence** — `candidateInterview.service.js:35-68`
20. **Cloudinary orphan cleanup on INSERT failure** — `candidateInterview.service.js:90-101`
21. **Interview completion with Gemini result generation** — `candidateInterview.service.js:1056-1214`
22. **Merge enqueue (INSERT IGNORE interview_session_media)** — `candidateInterview.service.js:1216-1224`
23. **setImmediate merge scheduling** — `candidateInterview.service.js:1226-1238`
24. **Cloudinary concatenateVideos (batched, max 15/pass)** — `cloudinary.plugin.js:248-318`
25. **Merge status state machine (pending→processing→ready/failed)** — `candidateInterview.service.js:1273-1423`
26. **Chunk cleanup after merge (DELETE + Cloudinary destroy)** — `candidateInterview.service.js:104-157`
27. **Final media URLs (raw, optimized MP4, HLS stream, thumbnail)** — `candidateInterview.service.js:1350-1373`
28. **Background merge poller (60s, 5 sessions/tick)** — `mediaMerge.plugin.js:1-48`
29. **Stale processing recovery (>15 min)** — `candidateInterview.service.js:1425-1453`
30. **Answer audio recording (separate from camera video recording)** — `useCandidateRecorder.ts:37-64`
31. **TTS question audio (ElevenLabs, IndexedDB cache in dev)** — `useQuestionAudio.ts`, `audio-cache.ts`
32. **Manual end interview with completion** — `useInterviewFlow.ts:466-526`
33. **Screen-share stop event handling** — `useScreenShare.ts:87-95`, `useInterviewFlow.ts:55-64`
34. **Component unmount cleanup (recorder stop, stream cleanup)** — `useInterviewFlow.ts:530-543`
35. **Flush remaining uploads on stop** — `useInterviewChunkRecorder.ts:453-488`

---

# 55. NOT IMPLEMENTED / NOT VERIFIED

1. **NOT IMPLEMENTED:** `beforeunload` handler to warn before tab close
2. **NOT IMPLEMENTED:** `visibilitychange` handler for tab switching
3. **NOT IMPLEMENTED:** Local persistence of recording chunks (IndexedDB/Storage)
4. **NOT IMPLEMENTED:** Offline queue with persistent retry beyond browser session
5. **NOT IMPLEMENTED:** Camera track-ended handler
6. **NOT IMPLEMENTED:** Microphone track-ended handler
7. **NOT IMPLEMENTED:** `navigator.onLine` awareness in chunk uploader
8. **NOT IMPLEMENTED:** Session recovery on reconnection after crash/close
9. **NOT IMPLEMENTED:** Adaptive bitrate based on network conditions
10. **NOT IMPLEMENTED:** Client-side video compression before upload
11. **NOT IMPLEMENTED:** Web Worker for upload processing
12. **NOT IMPLEMENTED:** Merge progress visibility to users
13. **NOT IMPLEMENTED:** Partial merge capability for missing chunks
14. **NOT IMPLEMENTED:** Media retention/cleanup policy for old assets
15. **NOT IMPLEMENTED:** Database UNIQUE constraint on `(session_id, media_type, chunk_index)`
16. **NOT IMPLEMENTED:** File size limit per chunk upload
17. **NOT IMPLEMENTED:** Signed/token-based Cloudinary URLs
18. **NOT IMPLEMENTED:** Recording pause/resume
19. **NOT IMPLEMENTED:** TTS audio Cloudinary storage (field exists in schema but not populated)
20. **NOT IMPLEMENTED:** Recording preview/playback before finalization
21. **NOT VERIFIED:** Camera frame rate constraints (no explicit width/height/frameRate in `getUserMedia`)
22. **NOT VERIFIED:** Audio echo cancellation in `useInterview.startCamera()` (present in `useMediaRecorderCore` but not in `useInterview`'s direct `getUserMedia` call)

---

# 56. VERIFIED ACADEMIC DESCRIPTION

The Interview Recording and Media Management module implements a browser-based dual-stream video capture system for AI-driven job interviews. The system leverages the W3C MediaStream Recording API (`MediaRecorder`) to capture two independent media streams: a camera stream via `getUserMedia()` (containing the candidate's webcam video and microphone audio) and a screen stream via `getDisplayMedia()` (capturing the candidate's entire monitor at 15 frames per second without audio).

To address the memory constraints of long-duration recordings (up to 60 minutes), the system employs a novel chunking strategy: rather than using the built-in `timeslice` parameter of `MediaRecorder`, a new `MediaRecorder` instance is constructed for each 10-second interval. The previous recorder is programmatically stopped, and the next recorder is immediately started in the `onstop` callback, creating a seamless chain of fixed-duration chunks. Each chunk—a WebM-encoded `Blob`—is queued in memory and uploaded asynchronously to a Fastify-based backend via multipart HTTP POST requests while recording of subsequent chunks continues.

The backend performs multi-layer validation including JWT-based candidate authentication, session ownership verification, media type and chunk index range checks, and MIME type allowlisting. Valid chunks are uploaded to Cloudinary using the server-side SDK, with a hierarchical folder structure (`ai-interview/interviews/company_{id}/job_{id}/session_{unique_id}/{camera|screen}/`) and sequentially numbered public IDs. Chunk metadata—including Cloudinary public IDs, secure URLs, file sizes, durations, and timestamps—is persisted in MySQL's `interview_media_chunks` table. A compensation-based error handling approach is employed: if the MySQL INSERT fails after a successful Cloudinary upload, the orphaned Cloudinary asset is destroyed.

Upload reliability is addressed through a retry mechanism (up to three attempts per chunk with linear backoff) and a global serialization lock implemented as a singleton Promise chain, ensuring ordered Cloudinary operations across both media streams. Idempotency is maintained through application-level duplicate detection based on session, media type, and chunk index.

Upon interview completion, media merge is scheduled asynchronously via `setImmediate`. The system inserts pending rows into `interview_session_media` and processes merges per media type: chunks are retrieved ordered by `chunk_index`, and Cloudinary's `fl_splice` transformation API concatenates them in batched passes (maximum 15 chunks per pass to avoid URL length limits). The final merged video is stored as a durable Cloudinary asset with multiple derived resources: a raw WebM URL, an H.264/AAC-encoded MP4 optimized URL, an HLS adaptive streaming URL (.m3u8), and a JPG poster thumbnail. Individual chunk assets and database rows are then cleaned up. A background poller (60-second interval, processing up to five sessions per tick) handles pending, failed, and stale processing states, providing self-healing capabilities.

The architecture separates concerns effectively: binary media resides entirely in Cloudinary's CDN, while MySQL stores only metadata and URL pointers. Camera and screen recordings are maintained as independent streams throughout the pipeline—from capture, through chunked upload, to separate final merged videos—enabling distinct handling and playback of each media type.

---

# 57. SOURCE CODE REFERENCE INDEX

### FRONTEND

| Component / Hook / Service | File Path | Responsibility |
|---|---|---|
| Record page | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/page.tsx` | Main interview record page |
| `useInterviewFlow` | `.../record/hooks/useInterviewFlow.ts` | Orchestrates all interview hooks; start/end/answer flow |
| `useInterview` | `.../record/hooks/useInterview.ts` | Camera stream, session state, timer |
| `useScreenShare` | `.../record/hooks/useScreenShare.ts` | `getDisplayMedia`, screen stream lifecycle, track end handler |
| `useInterviewChunkRecorder` | `.../record/hooks/useInterviewChunkRecorder/useInterviewChunkRecorder.ts` | Core chunk recorder: new MR per 10s, upload queue, retry |
| `chunkUploadLock` | `.../record/hooks/useInterviewChunkRecorder/chunkUploadLock.ts` | Global Promise-chain upload serialization |
| `types.ts` | `.../record/hooks/useInterviewChunkRecorder/types.ts` | `MediaType`, `UploadChunk`, hook props/return types |
| `useCandidateRecorder` | `.../record/hooks/useCandidateRecorder.ts` | Ephemeral audio-only answer recorder for STT |
| `useElevenLabsSTT` | `.../record/hooks/useElevenLabsSTT.ts` | Real-time speech-to-text via ElevenLabs Scribe |
| `useQuestionAudio` | `.../record/hooks/useQuestionAudio.ts` | TTS question audio playback with IndexedDB cache |
| `useMediaRecorderCore` | `apps/frontend/src/hooks/useMediaRecorderCore.ts` | Generic MediaRecorder wrapper (used by answer recorder) |
| `CandidateCamera` | `.../record/components/CandidateCamera.tsx` | Camera preview video + REC indicator |
| `HiddenAudio` | `.../record/components/HiddenAudio.tsx` | Hidden `<audio>` element for TTS playback |
| `candidateInterviewApi` | `apps/frontend/src/services/candidateInterview.ts` | RTK Query API definitions (uploadMediaChunk, completeInterview, etc.) |
| `baseApi` | `apps/frontend/src/services/baseRTK.ts` | Base RTK Query configuration with JWT auth |
| `audio-cache` | `apps/frontend/src/utils/audio-cache.ts` | IndexedDB TTS audio cache (dev only) |
| `types/candidate-interview.ts` | `apps/frontend/src/types/candidate-interview.ts` | TypeScript types (MediaChunkResponse, InterviewSession, etc.) |
| `store/common.ts` | `apps/frontend/src/store/reducers/common.ts` | Redux store for selected device IDs |
| Device check page | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/device-check/page.tsx` | Pre-recording device setup |

### BACKEND

| Component | File Path | Responsibility |
|---|---|---|
| Interview routes | `apps/backend/routes/candidateInterview.routes.js` | Route registration with auth preHandler |
| Interview controller | `apps/backend/controllers/candidateInterview.controller.js` | Request parsing, multipart handling |
| Interview service | `apps/backend/services/candidateInterview.service.js` | All business logic: upload, complete, merge, expire |
| `persistInterviewMediaChunk` | `apps/backend/services/candidateInterview.service.js:6-102` | Cloudinary upload + MySQL INSERT + orphan cleanup |
| `cleanupMergedMediaChunks` | `apps/backend/services/candidateInterview.service.js:104-157` | Post-merge chunk cleanup |
| `uploadMediaChunk` | `apps/backend/services/candidateInterview.service.js:1455-1595` | Chunk upload validation + orchestration |
| `completeInterview` | `apps/backend/services/candidateInterview.service.js:1056-1214` | Interview completion + merge scheduling |
| `mergeInterviewMedia` | `apps/backend/services/candidateInterview.service.js:1240-1271` | Per-session merge orchestration |
| `mergeSessionMediaType` | `apps/backend/services/candidateInterview.service.js:1273-1423` | Per-media-type merge logic |
| `processPendingMediaMerges` | `apps/backend/services/candidateInterview.service.js:1425-1453` | Background poller query handler |
| Cloudinary plugin | `apps/backend/plugins/cloudinary.plugin.js` | Cloudinary SDK wrapper: upload, concatenate, destroy |
| Media merge plugin | `apps/backend/plugins/mediaMerge.plugin.js` | Background poller setup (60s interval) |
| Middleware | `apps/backend/plugins/middleware.js` | JWT authentication decorators |
| Upload utils | `apps/backend/utils/upload.utils.js` | File validation utilities (extensions, sizes) |
| Invitation service (media read) | `apps/backend/services/invitation.service.js:531-570` | Read `interview_session_media` for company dashboard |

---

# 58. FINAL END-TO-END SEQUENCE DIAGRAM

```
Candidate    Browser/React         useInterview     useScreenShare    useInterviewChunkRecorder    Backend/Fastify    Cloudinary    MySQL
   │              │                    │                  │                    │                        │                │            │
   │──Start──────►│                    │                  │                    │                        │                │            │
   │              │──startInterview()─►│                  │                    │                        │                │            │
   │              │                    │──startCamera()──►│                    │                        │                │            │
   │              │                    │  getUserMedia()  │                    │                        │                │            │
   │              │                    │◄─cameraStream────│                    │                        │                │            │
   │              │                    │──start()─────────►                    │                        │                │            │
   │              │                    │                  │──getDisplayMedia()─►                        │                │            │
   │              │                    │                  │◄─screenStream──────│                        │                │            │
   │              │                    │──createSession()──────────────────────────────────────────────►│                │            │
   │              │                    │◄─session {uniqueId}────────────────────────────────────────────│                │            │
   │              │                    │──start(camStream)──────────────────────────►                    │                │            │
   │              │                    │                  │                    │──recordNextChunk()────►│                │            │
   │              │                    │                  │                    │  (new MR, 10s timer)   │                │            │
   │              │                    │──start(scrStream)──────────────────────────►                    │                │            │
   │              │                    │                  │                    │──recordNextChunk()────►│                │            │
   │              │                    │                  │                    │  (new MR, 10s timer)   │                │            │
   │              │                    │                  │                    │                        │                │            │
   │              │  [Every 10s for each stream]         │                    │                        │                │            │
   │              │                    │                  │                    │──ondataavailable──────►│                │            │
   │              │                    │                  │                    │  enqueueChunk(blob)    │                │            │
   │              │                    │                  │                    │──processQueue()────────►                │            │
   │              │                    │                  │                    │  uploadMediaChunk()──────────────────►│                │            │
   │              │                    │                  │                    │                        │──authenticate──►│                │
   │              │                    │                  │                    │                        │──validate──────►│                │
   │              │                    │                  │                    │                        │──upload()──────────────────►│            │
   │              │                    │                  │                    │                        │◄─{public_id,url}─────────────│            │
   │              │                    │                  │                    │                        │──INSERT chunk───►│────────────►│
   │              │                    │                  │                    │◄─{id, url, format}─────│                │            │            │
   │              │                    │                  │                    │  shift queue, next     │                │            │            │
   │              │                    │                  │                    │                        │                │            │
   │  ... (questions/answers continue) ...                │                    │                        │                │            │
   │              │                    │                  │                    │                        │                │            │
   │              │  [Outro audio ends]                   │                    │                        │                │            │
   │              │──onAudioEnded()───►│                  │                    │                        │                │            │
   │              │                    │──stop()──────────────────────────────────►                    │                │            │
   │              │                    │                  │                    │  (flush upload queue)  │                │            │
   │              │                    │──stop()──────────────────────────────────►                    │                │            │
   │              │                    │                  │──stop()─────────────►                        │                │            │
   │              │                    │──stopStreams()───►                    │                        │                │            │
   │              │                    │──completeInterview()──────────────────────────────────────────►│                │            │
   │              │                    │                  │                    │                        │──Gemini result─►│            │
   │              │                    │                  │                    │                        │──transaction───►│────────────►│
   │              │                    │                  │                    │                        │  INSERT result  │            │
   │              │                    │                  │                    │                        │  UPDATE session │            │
   │              │                    │                  │                    │                        │──scheduleMerge()─────────────►│            │
   │              │                    │                  │                    │                        │  INSERT IGNORE  │────────────►│
   │              │                    │                  │                    │                        │  session_media  │            │
   │              │                    │◄─────────────────────────────────────────────────────────────│                │            │
   │              │──navigate('/thank-you')               │                    │                        │                │            │
   │              │                    │                  │                    │                        │                │            │
   │              │                    │  [Background: mediaMerge.plugin.js]   │                        │                │            │
   │              │                    │                  │                    │                        │──mergeInterviewMedia()───────►│            │
   │              │                    │                  │                    │                        │──SELECT chunks───────────────►│            │
   │              │                    │                  │                    │                        │──concatenateVideos()─────────────────►│
   │              │                    │                  │                    │                        │  (fl_splice batches)          │            │
   │              │                    │                  │                    │                        │◄─final {public_id,urls}───────│            │
   │              │                    │                  │                    │                        │──UPDATE session_media─────────►│────────────►│
   │              │                    │                  │                    │                        │  SET ready + all URLs         │            │
   │              │                    │                  │                    │                        │──cleanup: DELETE chunks───────►│────────────►│
   │              │                    │                  │                    │                        │──destroy chunk assets─────────────────►│
   │              │                    │                  │                    │                        │                │            │            │
   │              │  [Final media available via interview_session_media]       │                        │                │            │            │
```

---

**END OF ANALYSIS**