import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, RefreshCw } from 'lucide-react';

// --- Types & Constants ---
type Point = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

const GRID_SIZE = 20;
const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION: Direction = 'UP';
const GAME_SPEED = 70;

const TRACKS = [
  {
    title: "SYS.AUDIO_01",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
  },
  {
    title: "SYS.AUDIO_02",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
  },
  {
    title: "SYS.AUDIO_03",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3"
  }
];

export default function App() {
  // --- Game State ---
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Direction>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isGamePaused, setIsGamePaused] = useState(false);

  // Use refs for state accessed inside the game loop to avoid stale closures
  const directionRef = useRef<Direction>(direction);
  const snakeRef = useRef<Point[]>(snake);
  const isGamePausedRef = useRef(isGamePaused);
  const gameOverRef = useRef(gameOver);

  // --- Music State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // --- Game Logic ---
  const generateFood = useCallback((): Point => {
    let newFood: Point;
    let isOccupied = true;
    while (isOccupied) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // eslint-disable-next-line no-loop-func
      isOccupied = snakeRef.current.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    }
    return newFood!;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    snakeRef.current = INITIAL_SNAKE;
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    gameOverRef.current = false;
    setIsGamePaused(false);
    isGamePausedRef.current = false;
    setFood(generateFood());
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for arrow keys
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ' && gameOver) {
        resetGame();
        return;
      }

      if (e.key === ' ' && !gameOver) {
        setIsGamePaused(prev => {
          isGamePausedRef.current = !prev;
          return !prev;
        });
        return;
      }

      if (isGamePausedRef.current || gameOverRef.current) return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (directionRef.current !== 'DOWN') {
            setDirection('UP');
            directionRef.current = 'UP';
          }
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (directionRef.current !== 'UP') {
            setDirection('DOWN');
            directionRef.current = 'DOWN';
          }
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (directionRef.current !== 'RIGHT') {
            setDirection('LEFT');
            directionRef.current = 'LEFT';
          }
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (directionRef.current !== 'LEFT') {
            setDirection('RIGHT');
            directionRef.current = 'RIGHT';
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, generateFood]);

  useEffect(() => {
    const moveSnake = () => {
      if (gameOverRef.current || isGamePausedRef.current) return;

      setSnake(prevSnake => {
        const head = prevSnake[0];
        const newHead = { ...head };

        switch (directionRef.current) {
          case 'UP': newHead.y -= 1; break;
          case 'DOWN': newHead.y += 1; break;
          case 'LEFT': newHead.x -= 1; break;
          case 'RIGHT': newHead.x += 1; break;
        }

        // Check collisions
        if (
          newHead.x < 0 || newHead.x >= GRID_SIZE ||
          newHead.y < 0 || newHead.y >= GRID_SIZE ||
          prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)
        ) {
          setGameOver(true);
          gameOverRef.current = true;
          if (score > highScore) {
            setHighScore(score);
          }
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check food
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood());
        } else {
          newSnake.pop();
        }

        snakeRef.current = newSnake;
        return newSnake;
      });
    };

    const gameInterval = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(gameInterval);
  }, [food, score, highScore, generateFood]);

  // --- Music Logic ---
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    if (isPlaying) {
      audioRef.current?.play().catch(e => console.error("Audio play error:", e));
    } else {
      audioRef.current?.pause();
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  
  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleTrackEnded = () => {
    nextTrack();
  };

  return (
    <div className="min-h-screen bg-black text-[#00FFFF] flex flex-col items-center justify-center font-digital overflow-hidden screen-tear selection:bg-[#FF00FF] selection:text-black">
      
      {/* Static Noise Overlay */}
      <div className="static-noise"></div>

      <div className="z-10 w-full max-w-4xl px-4 flex flex-col items-center gap-8 relative">
        
        {/* Header */}
        <div className="w-full flex justify-between items-end border-b-4 border-[#FF00FF] pb-4">
          <div>
            <h1 
              className="text-5xl md:text-6xl font-black tracking-tighter text-[#00FFFF] glitch-text"
              data-text="SYS.SNAKE_PROTOCOL"
            >
              SYS.SNAKE_PROTOCOL
            </h1>
            <p className="text-[#FF00FF] text-sm mt-2 tracking-widest uppercase font-bold animate-pulse">ERR_0x00F: MEMORY_CORRUPTION</p>
          </div>
          <div className="text-right">
            <div 
              className="text-5xl font-bold text-[#00FFFF] glitch-text"
              data-text={score.toString().padStart(4, '0')}
            >
              {score.toString().padStart(4, '0')}
            </div>
            <div className="text-sm text-[#FF00FF] tracking-widest uppercase font-bold mt-1">
              MAX_HARVEST: {highScore.toString().padStart(4, '0')}
            </div>
          </div>
        </div>

        {/* Game Board */}
        <div className="relative">
          <div 
            className="relative bg-black border-4 border-[#00FFFF] overflow-hidden"
            style={{ 
              width: `${GRID_SIZE * 20}px`, 
              height: `${GRID_SIZE * 20}px`,
              boxShadow: '8px 8px 0px #FF00FF'
            }}
          >
            {/* Grid Background - Harsh lines */}
            <div 
              className="absolute inset-0 opacity-20 pointer-events-none"
              style={{
                backgroundImage: `linear-gradient(to right, #FF00FF 1px, transparent 1px), linear-gradient(to bottom, #FF00FF 1px, transparent 1px)`,
                backgroundSize: `20px 20px`
              }}
            />

            {/* Snake */}
            {snake.map((segment, index) => {
              const isHead = index === 0;
              return (
                <div
                  key={`${segment.x}-${segment.y}-${index}`}
                  className="absolute"
                  style={{
                    left: `${segment.x * 20}px`,
                    top: `${segment.y * 20}px`,
                    width: '20px',
                    height: '20px',
                    backgroundColor: isHead ? '#00FFFF' : '#FF00FF',
                    border: '1px solid #000',
                    zIndex: isHead ? 10 : 5,
                  }}
                />
              )
            })}

            {/* Food */}
            <div
              className="absolute animate-[ping_0.5s_cubic-bezier(0,0,0.2,1)_infinite]"
              style={{
                left: `${food.x * 20}px`,
                top: `${food.y * 20}px`,
                width: '20px',
                height: '20px',
                backgroundColor: '#00FFFF',
              }}
            />

            {/* Overlays */}
            {gameOver && (
              <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20 border-4 border-[#FF00FF]">
                <h2 className="text-4xl font-bold text-[#FF00FF] mb-2 glitch-text" data-text="FATAL_EXCEPTION">FATAL_EXCEPTION</h2>
                <p className="text-[#00FFFF] mb-6 text-xl">DATA_HARVESTED: {score}</p>
                <button 
                  onClick={resetGame}
                  className="flex items-center gap-2 px-6 py-3 bg-[#FF00FF] text-black border-2 border-[#00FFFF] hover:bg-[#00FFFF] hover:text-black transition-none font-bold tracking-wider uppercase"
                >
                  <RefreshCw size={20} />
                  EXECUTE_REBOOT_SEQ
                </button>
              </div>
            )}

            {isGamePaused && !gameOver && (
              <div className="absolute inset-0 bg-black/90 flex items-center justify-center z-20">
                <h2 className="text-4xl font-bold text-[#00FFFF] tracking-widest glitch-text" data-text="AWAITING_INPUT">
                  AWAITING_INPUT
                </h2>
              </div>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="text-[#FF00FF] text-sm flex gap-6 uppercase font-bold">
          <span className="flex items-center gap-2">INPUT: <kbd className="bg-[#00FFFF] px-2 py-1 text-black">WASD</kbd> / <kbd className="bg-[#00FFFF] px-2 py-1 text-black">ARROWS</kbd></span>
          <span className="flex items-center gap-2">HALT: <kbd className="bg-[#00FFFF] px-2 py-1 text-black">SPACE</kbd></span>
        </div>

        {/* Music Player */}
        <div className="w-full bg-black border-4 border-[#FF00FF] p-6 relative overflow-hidden" style={{ boxShadow: '8px 8px 0px #00FFFF' }}>
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            
            {/* Track Info */}
            <div className="flex items-center gap-4 w-full md:w-1/3">
              <div className={`w-12 h-12 bg-[#00FFFF] flex items-center justify-center border-2 border-black ${isPlaying ? 'animate-pulse' : ''}`}>
                <div className="w-6 h-6 bg-black" />
              </div>
              <div className="overflow-hidden">
                <p className="text-xs text-[#FF00FF] font-bold tracking-wider uppercase mb-1">AUDIO_STREAM_ACTIVE</p>
                <p className="text-lg text-[#00FFFF] truncate pr-4 uppercase">{TRACKS[currentTrackIndex].title}</p>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-6">
              <button 
                onClick={prevTrack}
                className="text-[#FF00FF] hover:text-[#00FFFF] hover:bg-[#FF00FF] p-2 transition-none border-2 border-transparent hover:border-[#00FFFF]"
              >
                <SkipBack size={32} />
              </button>
              
              <button 
                onClick={togglePlay}
                className="w-16 h-16 bg-[#00FFFF] flex items-center justify-center text-black hover:bg-[#FF00FF] hover:text-[#00FFFF] transition-none border-4 border-black shadow-[4px_4px_0px_#FF00FF]"
              >
                {isPlaying ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
              </button>
              
              <button 
                onClick={nextTrack}
                className="text-[#FF00FF] hover:text-[#00FFFF] hover:bg-[#FF00FF] p-2 transition-none border-2 border-transparent hover:border-[#00FFFF]"
              >
                <SkipForward size={32} />
              </button>
            </div>

            {/* Volume */}
            <div className="flex items-center gap-3 w-full md:w-1/3 justify-end">
              <button 
                onClick={() => setIsMuted(!isMuted)}
                className="text-[#00FFFF] hover:text-[#FF00FF] transition-none"
              >
                {isMuted || volume === 0 ? <VolumeX size={28} /> : <Volume2 size={28} />}
              </button>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.01" 
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  setVolume(parseFloat(e.target.value));
                  if (parseFloat(e.target.value) > 0) setIsMuted(false);
                }}
                className="w-24 h-2 bg-black border-2 border-[#FF00FF] appearance-none cursor-pointer accent-[#00FFFF]"
              />
            </div>

          </div>

          {/* Hidden Audio Element */}
          <audio 
            ref={audioRef}
            src={TRACKS[currentTrackIndex].url}
            onEnded={handleTrackEnded}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />
        </div>

      </div>
    </div>
  );
}
