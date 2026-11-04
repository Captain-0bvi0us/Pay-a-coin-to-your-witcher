const pools: { [src: string]: HTMLAudioElement[] } = {};
const poolSize = 4;

function poolFor(src: string): HTMLAudioElement[] {
  const existing = pools[src];

  if (existing) {
    return existing;
  }

  const clips: HTMLAudioElement[] = [];

  for (let index = 0; index < poolSize; index += 1) {
    const clip = new Audio(src);
    clip.preload = 'auto';
    clips.push(clip);
  }

  pools[src] = clips;
  return clips;
}

export function warmEffect(src: string): void {
  poolFor(src);
}

export function playEffect(src: string, volume: number): void {
  const clips = poolFor(src);
  let clip = clips[0];

  for (let index = 0; index < clips.length; index += 1) {
    if (clips[index].paused) {
      clip = clips[index];
      break;
    }
  }

  clip.volume = volume;

  if (clip.readyState >= 1) {
    clip.currentTime = 0;
  }

  const pending = clip.play();

  if (pending) {
    pending.catch(() => undefined);
  }
}
