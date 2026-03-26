export async function extractFrames(
  file: File,
  fps: number = 1,
  onProgress?: (progress: number) => void
): Promise<{ time: number; data: string }[]> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = URL.createObjectURL(file);
    video.muted = true;
    video.playsInline = true;
    
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.top = '-9999px';
    container.appendChild(video);
    document.body.appendChild(container);

    video.onloadedmetadata = async () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context not supported');

        const duration = video.duration;
        const frames: { time: number; data: string }[] = [];
        const interval = 1 / fps;

        for (let time = 0; time < duration; time += interval) {
          video.currentTime = time;
          await new Promise(r => {
            const onSeeked = () => {
              video.removeEventListener('seeked', onSeeked);
              r(null);
            };
            video.addEventListener('seeked', onSeeked);
          });

          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const base64 = canvas.toDataURL('image/jpeg', 0.7).split(',')[1];
          frames.push({ time: Math.round(time), data: base64 });

          if (onProgress) onProgress(time / duration);
        }

        URL.revokeObjectURL(video.src);
        document.body.removeChild(container);
        resolve(frames);
      } catch (err) {
        document.body.removeChild(container);
        reject(err);
      }
    };

    video.onerror = () => {
      document.body.removeChild(container);
      reject(new Error('Video load error'));
    };
    video.load();
  });
}

export async function joinClips(
  file: File,
  clips: { start: number; end: number }[],
  onProgress?: (progress: number) => void
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = URL.createObjectURL(file);
    video.muted = true;
    video.playsInline = true;
    
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.top = '-9999px';
    container.appendChild(video);
    document.body.appendChild(container);

    video.onloadedmetadata = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context not supported');

        // @ts-ignore
        const stream = canvas.captureStream ? canvas.captureStream(30) : canvas.mozCaptureStream(30);
        
        const recorder = new MediaRecorder(stream, { 
          mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm',
          videoBitsPerSecond: 8000000 
        });
        
        const chunks: Blob[] = [];
        recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
        recorder.onstop = () => {
          URL.revokeObjectURL(video.src);
          document.body.removeChild(container);
          resolve(new Blob(chunks, { type: 'video/webm' }));
        };

        recorder.start();
        
        let currentClipIndex = 0;
        let isRecording = true;
        let isSeeking = false;

        const drawFrame = () => {
          if (!isRecording) return;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          requestAnimationFrame(drawFrame);
        };

        const playNextClip = async () => {
          if (currentClipIndex >= clips.length) {
            isRecording = false;
            setTimeout(() => {
              recorder.stop();
              video.pause();
              if (onProgress) onProgress(1);
            }, 100);
            return;
          }

          isSeeking = true;
          const clip = clips[currentClipIndex];
          video.currentTime = clip.start;
          
          await new Promise(r => {
            const onSeeked = () => {
              video.removeEventListener('seeked', onSeeked);
              r(null);
            };
            video.addEventListener('seeked', onSeeked);
          });

          await video.play().catch(reject);
          isSeeking = false;

          if (onProgress) onProgress(currentClipIndex / clips.length);
        };

        const checkTime = () => {
          if (!isRecording || isSeeking) {
            requestAnimationFrame(checkTime);
            return;
          }
          const clip = clips[currentClipIndex];
          if (video.currentTime >= clip.end) {
            video.pause();
            currentClipIndex++;
            playNextClip();
          }
          requestAnimationFrame(checkTime);
        };

        requestAnimationFrame(drawFrame);
        playNextClip();
        requestAnimationFrame(checkTime);

      } catch (err) {
        document.body.removeChild(container);
        reject(err);
      }
    };
    
    video.onerror = () => {
      document.body.removeChild(container);
      reject(new Error('Video load error'));
    };
    video.load();
  });
}

export async function recordClip(
  file: File,
  start: number,
  end: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = URL.createObjectURL(file);
    video.muted = true;
    video.playsInline = true;
    
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.top = '-9999px';
    container.appendChild(video);
    document.body.appendChild(container);

    video.onloadedmetadata = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context not supported');

        // @ts-ignore
        const stream = canvas.captureStream ? canvas.captureStream(30) : canvas.mozCaptureStream(30);
        
        const recorder = new MediaRecorder(stream, { 
          mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm',
          videoBitsPerSecond: 8000000 
        });
        
        const chunks: Blob[] = [];
        recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
        recorder.onstop = () => {
          URL.revokeObjectURL(video.src);
          document.body.removeChild(container);
          resolve(new Blob(chunks, { type: 'video/webm' }));
        };

        recorder.start();
        
        let isRecording = true;
        let isSeeking = false;

        const drawFrame = () => {
          if (!isRecording || isSeeking) {
            requestAnimationFrame(drawFrame);
            return;
          }
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          requestAnimationFrame(drawFrame);
        };

        // Seek and wait
        isSeeking = true;
        video.currentTime = start;
        video.addEventListener('seeked', async function onSeeked() {
          video.removeEventListener('seeked', onSeeked);
          
          try {
            await video.play();
            isSeeking = false;
            
            const checkTime = () => {
              if (video.currentTime >= end) {
                isRecording = false;
                // Tiny delay to capture final frame
                setTimeout(() => {
                  recorder.stop();
                  video.pause();
                }, 100);
              } else {
                if (isRecording) requestAnimationFrame(checkTime);
              }
            };
            
            requestAnimationFrame(drawFrame);
            requestAnimationFrame(checkTime);
          } catch (err) {
            reject(err);
          }
        });

      } catch (err) {
        document.body.removeChild(container);
        reject(err);
      }
    };
    
    video.onerror = () => {
      document.body.removeChild(container);
      reject(new Error('Video load error'));
    };
    video.load();
  });
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}
