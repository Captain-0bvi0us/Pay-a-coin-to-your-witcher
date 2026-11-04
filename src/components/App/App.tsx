import { useCallback, useEffect, useRef, useState } from 'react';

import gameOverUrl from '../../assets/sound/gameover.mp3';
import soundtrackUrl from '../../assets/sound/soundtrack.mp3';
import { GameOverScreen } from '../GameOverScreen';
import { GameScreen } from '../GameScreen';
import { playEffect, warmEffect } from '../sound';
import { StartScreen } from '../StartScreen';

import style from './App.module.less';

type ScreenName = 'start' | 'playing' | 'gameover';

const musicVolume = 0.45;
const gameOverVolume = 0.85;

function syncSoundtrack(audio: HTMLAudioElement | null, screen: ScreenName): void {
  if (!audio) {
    return;
  }

  if (screen === 'gameover') {
    audio.pause();
    return;
  }

  audio.volume = musicVolume;

  const pending = audio.play();

  if (pending) {
    pending.catch(() => undefined);
  }
}

export const App = () => {
  const [screen, setScreen] = useState<ScreenName>('start');
  const [score, setScore] = useState(0);
  const soundtrackRef = useRef<HTMLAudioElement | null>(null);
  const screenRef = useRef<ScreenName>('start');
  screenRef.current = screen;

  useEffect(() => {
    warmEffect(gameOverUrl);
    syncSoundtrack(soundtrackRef.current, 'start');

    const unlock = () => {
      if (screenRef.current === 'gameover') {
        return;
      }

      syncSoundtrack(soundtrackRef.current, screenRef.current);
    };

    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const startGame = useCallback(() => {
    setScore(0);
    setScreen('playing');
    syncSoundtrack(soundtrackRef.current, 'playing');
  }, []);

  const handleLose = useCallback((finalScore: number) => {
    setScore(finalScore);
    setScreen('gameover');
    syncSoundtrack(soundtrackRef.current, 'gameover');
    playEffect(gameOverUrl, gameOverVolume);
  }, []);

  const openMenu = useCallback(() => {
    setScreen('start');
    syncSoundtrack(soundtrackRef.current, 'start');
  }, []);

  return (
    <div className={style.app}>
      <audio ref={soundtrackRef} src={soundtrackUrl} loop preload="auto" />
      {screen === 'start' && <StartScreen onStart={startGame} />}
      {screen === 'playing' && <GameScreen onLose={handleLose} />}
      {screen === 'gameover' && <GameOverScreen score={score} onRestart={startGame} onMenu={openMenu} />}
    </div>
  );
};
