import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Ghost, Skull, VolumeX, AlertTriangle } from 'lucide-react';

const TRACKS = [
  { id: 'T01', name: 'SYS://ORPHAN_PROCESS', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3', artist: 'AI_SYNTH_CORE' },
  { id: 'T02', name: 'SYS://NEURAL_DECAY', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3', artist: 'CORRUPTED_SECTOR' },
  { id: 'T03', name: 'SYS://VOID_HARMONICS', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3', artist: 'ALGORITHM_9' }
];

const GRID_SIZE = 22;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };

export default function App() {
  const [currentTrackIdx, setCurrentTrackIdx] = useState(0);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const snakeRef = useRef(INITIAL_SNAKE);
  const dirRef = useRef(INITIAL_DIRECTION);
  const foodRef = useRef({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameRunning, setGameRunning] = useState(false);
  const [, setRenderTick] = useState(0);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(1);

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds)) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlayingAudio) audioRef.current.pause();
      else audioRef.current.play();
      setIsPlayingAudio(!isPlayingAudio);
    }
  };

  const skipTrack = () => setCurrentTrackIdx((prev) => (prev + 1) % TRACKS.length);
  const prevTrack = () => setCurrentTrackIdx((prev) => (prev > 0 ? prev - 1 : TRACKS.length - 1));

  useEffect(() => {
    if (isPlayingAudio && audioRef.current) {
      audioRef.current.play().catch(() => setIsPlayingAudio(false));
    }
  }, [currentTrackIdx, isPlayingAudio]);

  const resetGame = () => {
    snakeRef.current = INITIAL_SNAKE;
    dirRef.current = INITIAL_DIRECTION;
    foodRef.current = { x: Math.floor(Math.random() * GRID_SIZE), y: Math.floor(Math.random() * GRID_SIZE) };
    setScore(0);
    setGameOver(false);
    setGameRunning(true);
    setRenderTick(t => t + 1);
  };

  const tick = useCallback(() => {
    if (!gameRunning || gameOver) return;

    const snake = snakeRef.current;
    const head = snake[0];
    const dir = dirRef.current;

    const newHead = { x: head.x + dir.x, y: head.y + dir.y };

    if (
      newHead.x < 0 || newHead.x >= GRID_SIZE || 
      newHead.y < 0 || newHead.y >= GRID_SIZE ||
      snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)
    ) {
      setGameOver(true);
      setGameRunning(false);
      setHighScore(prev => Math.max(prev, score));
      return;
    }

    const newSnake = [newHead, ...snake];
    
    if (newHead.x === foodRef.current.x && newHead.y === foodRef.current.y) {
      setScore(s => s + Math.floor(Math.random() * 50) + 10);
      let valid = false;
      let nf = { x: 0, y: 0 };
      while (!valid) {
        nf = { x: Math.floor(Math.random() * GRID_SIZE), y: Math.floor(Math.random() * GRID_SIZE) };
        valid = !newSnake.some(s => s.x === nf.x && s.y === nf.y);
      }
      foodRef.current = nf;
    } else {
      newSnake.pop();
    }
    
    snakeRef.current = newSnake;
    setRenderTick(t => t + 1);
  }, [gameRunning, gameOver, score]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (gameRunning) {
      interval = setInterval(tick, 100);
    }
    return () => clearInterval(interval);
  }, [gameRunning, tick]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ' && !gameRunning) {
        resetGame();
        return;
      }

      const currentDir = dirRef.current;
      switch(e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (currentDir.y !== 1) dirRef.current = { x: 0, y: -1 }; break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (currentDir.y !== -1) dirRef.current = { x: 0, y: 1 }; break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (currentDir.x !== 1) dirRef.current = { x: -1, y: 0 }; break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (currentDir.x !== -1) dirRef.current = { x: 1, y: 0 }; break;
      }
    };
    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameRunning]);

  return (
    <div id="app-root" className="flex flex-col h-screen w-screen overflow-hidden text-clip font-mono bg-bg text-cyan tearing">
      <div className="scanlines"></div>
      <div className="noise"></div>

      {/* HEADER */}
      <header id="top-nav" className="h-[70px] md:h-[80px] border-b-4 border-cyan flex items-center justify-between px-4 md:px-8 bg-[#0a0a0a] shrink-0 z-10 relative shadow-[0_4px_0_var(--color-magenta)]">
        <div className="flex items-center gap-2 md:gap-4">
          <Ghost className="w-6 h-6 md:w-8 md:h-8 text-magenta animate-pulse" />
          <div className="text-[12px] md:text-xl font-bold text-cyan drop-shadow-[2px_2px_0_var(--color-magenta)] tracking-widest">CYBER_SLITHER.sys</div>
        </div>
        <div className="text-[8px] md:text-[10px] uppercase text-magenta tracking-widest flex flex-col items-end gap-1">
          <span>MEM_ALLOC: <span className="text-cyan">OK</span></span>
          <span>FREQ: <span className="text-cyan">{144 + score}Hz</span></span>
        </div>
      </header>
      
      {/* MAIN */}
      <main id="main-content" className="flex-1 flex flex-col lg:grid lg:grid-cols-[280px_1fr_240px] gap-4 lg:p-4 bg-bg overflow-hidden relative z-10">
        
        {/* MUSIC PANEL */}
        <aside id="audio-panel" className="bg-[#050505] p-4 md:p-6 flex flex-col overflow-y-auto border-2 border-magenta shrink-0 hidden lg:flex shadow-[4px_4px_0_var(--color-cyan)]">
          <div className="flex items-center justify-between border-b-2 border-cyan pb-3 mb-6">
            <span className="text-[12px] font-bold text-magenta">AUDIO_OVERRIDE</span>
            <VolumeX className="w-5 h-5 text-cyan" />
          </div>
          <ul className="list-none flex flex-col gap-4 shrink-0">
            {TRACKS.map((track, idx) => (
              <li 
                key={track.id} 
                id={`track-${idx}`}
                className={`p-4 shrink-0 cursor-pointer transition-all border-2 ${idx === currentTrackIdx ? 'border-cyan bg-cyan text-bg font-bold transform translate-x-2' : 'border-magenta/50 text-magenta hover:bg-magenta/20'}`}
                onClick={() => setCurrentTrackIdx(idx)}
              >
                <div className="text-[10px] mb-2 truncate">{idx === currentTrackIdx ? '>> ' : ''}{track.name}</div>
                <div className="text-[8px] opacity-80">{track.artist}</div>
              </li>
            ))}
          </ul>
          
          <div className="mt-auto hidden lg:block pt-6">
             <AlertTriangle className="w-8 h-8 mx-auto mb-4 text-magenta animate-pulse" />
             <div className="text-[8px] text-cyan/50 text-center uppercase leading-loose">
               Warning: Unlicensed neural desync imminent during continuous playback.
             </div>
          </div>
        </aside>

        {/* GAME CONTAINER */}
        <section id="game-section" className="bg-[#050505] flex flex-col items-center justify-center relative overflow-hidden py-4 sm:p-0">
          <div 
            id="game-canvas"
            className="w-full max-w-[320px] sm:max-w-[440px] aspect-square glitch-container bg-black/80 grid relative"
            style={{ 
              gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
              gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`
            }}
          >
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
              const x = i % GRID_SIZE;
              const y = Math.floor(i / GRID_SIZE);
              
              let bgClass = '';

              if (snakeRef.current[0] && snakeRef.current[0].x === x && snakeRef.current[0].y === y) {
                bgClass = 'snake-cell-head';
              } else if (snakeRef.current.some(s => s.x === x && s.y === y)) {
                bgClass = 'snake-cell-body';
              } else if (foodRef.current.x === x && foodRef.current.y === y) {
                bgClass = 'snake-food';
              }

              return (
                <div key={i} className={`w-full h-full border border-white/5 ${bgClass}`} />
              );
            })}

            {!gameRunning && !gameOver && (
              <div id="standby-overlay" className="absolute inset-0 bg-[#050505]/95 flex flex-col items-center justify-center z-20 m-2 border-2 border-cyan border-dashed">
                <h2 className="text-[12px] md:text-[16px] text-cyan mb-8 uppercase text-center drop-shadow-[2px_2px_0_var(--color-magenta)]">SYSTEM STANDBY</h2>
                <button 
                  id="start-btn"
                  onClick={resetGame}
                  className="px-6 py-4 bg-magenta text-bg text-[10px] md:text-xs uppercase font-bold cursor-pointer transition-colors shadow-[4px_4px_0_var(--color-cyan)] hover:shadow-[-4px_-4px_0_var(--color-cyan)] focus:outline-none"
                >
                  EXECUTE_PROTOCOL
                </button>
              </div>
            )}

            {gameOver && (
              <div id="fail-overlay" className="absolute inset-0 bg-magenta/20 backdrop-blur-sm flex flex-col items-center justify-center z-20 m-2 border-4 border-magenta">
                <h2 className="text-xl md:text-3xl text-magenta mb-4 bg-bg p-4 text-center leading-loose">CRITICAL<br/>FAIL</h2>
                <p className="text-[10px] md:text-xs text-cyan bg-bg px-6 py-3 mb-8 shadow-[4px_4px_0_var(--color-magenta)]">SCORE_LOG: {score}</p>
                <button 
                  id="restart-btn"
                  onClick={resetGame}
                  className="px-6 py-4 bg-cyan text-bg text-[10px] md:text-xs uppercase font-bold cursor-pointer transition-colors shadow-[4px_4px_0_var(--color-magenta)] hover:shadow-[-4px_-4px_0_var(--color-magenta)] focus:outline-none"
                >
                  RE_INITIALIZE
                </button>
              </div>
            )}
          </div>

          <div className="w-full max-w-[320px] sm:max-w-[440px] flex justify-between items-center mt-6 px-4 py-3 bg-magenta/10 border-l-4 border-magenta">
             <span className="text-[10px] md:text-xs text-cyan flex items-center gap-2">
                <Skull className="w-4 h-4 md:w-5 md:h-5 text-magenta"/>
                SCORE: {score.toString().padStart(5, '0')}
             </span>
             <span className="text-[8px] md:text-[10px] text-cyan/60 animate-pulse">USE ARROWS / WASD</span>
          </div>
        </section>

        {/* STATS PANEL */}
        <aside id="stats-panel" className="bg-[#050505] p-6 lg:flex flex-col overflow-y-auto border-2 border-cyan hidden shadow-[-4px_4px_0_var(--color-magenta)] shrink-0 gap-6">
          <div id="stat-current">
            <div className="text-[8px] md:text-[10px] uppercase text-magenta mb-3 tracking-widest border-b border-magenta/30 pb-2">CURR_SCORE</div>
            <div className="text-xl md:text-2xl text-cyan drop-shadow-[2px_2px_0_var(--color-magenta)]">{score.toString().padStart(5, '0')}</div>
          </div>
          <div id="stat-high">
            <div className="text-[8px] md:text-[10px] uppercase text-magenta mb-3 tracking-widest border-b border-magenta/30 pb-2">PEAK_SCORE</div>
            <div className="text-xl md:text-2xl text-cyan drop-shadow-[2px_2px_0_var(--color-magenta)]">{Math.max(highScore, score).toString().padStart(5, '0')}</div>
          </div>
          <div id="stat-multi">
            <div className="text-[8px] md:text-[10px] uppercase text-cyan mb-3 tracking-widest border-b border-cyan/30 pb-2">DATA_MULTIPLIER</div>
            <div className="text-xl md:text-2xl text-magenta animate-pulse">x{(1.0 + Math.floor(score/100)*0.1).toFixed(1)}</div>
          </div>
          <div id="stat-level">
            <div className="text-[8px] md:text-[10px] uppercase text-cyan mb-3 tracking-widest border-b border-cyan/30 pb-2">SECTOR_LEVEL</div>
            <div className="text-xl md:text-2xl text-cyan drop-shadow-[2px_2px_0_var(--color-magenta)]">{(1 + Math.floor(score/200)).toString().padStart(2, '0')}</div>
          </div>
        </aside>
      </main>

      {/* FOOTER CONTROLS */}
      <footer id="playback-controls" className="h-[90px] md:h-[100px] bg-[#111111] border-t-4 border-magenta flex flex-col md:flex-row md:items-center px-4 md:px-10 gap-2 md:gap-10 shrink-0 z-10 relative shadow-[0_-4px_0_var(--color-cyan)] py-2 md:py-0 justify-center">
        <audio 
          ref={audioRef} 
          src={TRACKS[currentTrackIdx].url} 
          onEnded={skipTrack}
          onTimeUpdate={(e) => {
            const tgt = e.target as HTMLAudioElement;
            setAudioProgress(tgt.currentTime);
            if (tgt.duration) setAudioDuration(tgt.duration);
          }}
          onLoadedMetadata={(e) => {
             if ((e.target as HTMLAudioElement).duration) {
               setAudioDuration((e.target as HTMLAudioElement).duration);
             }
          }}
          autoPlay={isPlayingAudio} 
        />
        
        <div id="now-playing-info" className="w-full md:w-[240px] flex items-center justify-between md:flex-col md:items-start shrink-0">
          <div className="text-[8px] uppercase text-magenta mb-1 tracking-widest hidden md:block">STREAMING_NOW</div>
          <div className="flex flex-row md:flex-col justify-between w-full md:w-auto items-center md:items-start gap-2 md:gap-1">
             <div className="text-[8px] sm:text-[10px] font-bold text-cyan truncate w-[140px] md:w-full">{TRACKS[currentTrackIdx].name}</div>
             <div className="text-[8px] text-cyan/60 truncate">{TRACKS[currentTrackIdx].artist}</div>
          </div>
        </div>
        
        <div id="transport-controls" className="flex items-center justify-center gap-4 md:gap-6 shrink-0 pt-2 md:pt-0">
          <button id="btn-prev" className="w-8 h-8 md:w-12 md:h-12 border-2 border-cyan flex items-center justify-center text-cyan cursor-pointer hover:bg-cyan hover:text-bg focus:outline-none transition-colors" onClick={prevTrack}>
            <SkipBack className="w-3 h-3 md:w-5 md:h-5" />
          </button>
          <button id="btn-play" className="w-[40px] h-[40px] md:w-[60px] md:h-[60px] bg-magenta text-bg border-2 border-magenta flex items-center justify-center cursor-pointer hover:bg-bg hover:text-magenta transition-colors focus:outline-none" onClick={togglePlay}>
            {isPlayingAudio ? <Pause className="w-4 h-4 md:w-6 md:h-6" fill="currentColor" /> : <Play className="w-4 h-4 md:w-6 md:h-6" fill="currentColor" opacity={0.6}/>}
          </button>
          <button id="btn-next" className="w-8 h-8 md:w-12 md:h-12 border-2 border-cyan flex items-center justify-center text-cyan cursor-pointer hover:bg-cyan hover:text-bg focus:outline-none transition-colors" onClick={skipTrack}>
            <SkipForward className="w-3 h-3 md:w-5 md:h-5" />
          </button>
        </div>
        
        <div id="progress-wrapper" className="flex-1 flex flex-col gap-2 justify-center hidden sm:flex w-full">
          <div className="flex justify-between font-mono text-[8px] md:text-[10px] text-magenta">
             <span id="time-current">{formatTime(audioProgress)}</span>
             <span id="time-total">{formatTime(audioDuration)}</span>
          </div>
          <div 
             id="progress-track"
             className="h-3 md:h-4 border-2 border-cyan w-full relative cursor-pointer group bg-bg" 
             onClick={(e) => {
               if (audioRef.current && audioDuration) {
                 const bounds = e.currentTarget.getBoundingClientRect();
                 const perc = Math.max(0, Math.min(1, (e.clientX - bounds.left) / bounds.width));
                 audioRef.current.currentTime = perc * audioDuration;
               }
             }}
          >
             <div id="progress-fill" className="h-full bg-cyan/80 group-hover:bg-cyan transition-all" style={{ width: `${Math.max(0, Math.min(100, (audioProgress / audioDuration) * 100))}%` }}></div>
          </div>
        </div>
      </footer>
    </div>
  );
}
