import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, Music, Trophy, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// dummy tracks (SoundHelix provides public demo mp3s)
const tracks = [
  { id: 1, title: "scribble beats vol 1", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { id: 2, title: "paper textures", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { id: 3, title: "graphite harmony", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
];

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION = { x: 0, y: -1 }; // moving up

export default function App() {
  // music state
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // game state
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(true);

  // touch state for swipes
  const touchStart = useRef<{ x: number, y: number } | null>(null);

  // sound logic
  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(e => console.log("audio play blocked", e));
      }
      setIsPlaying(!isPlaying);
    }
  };

  const skipTrack = () => {
    const nextIndex = (currentTrackIndex + 1) % tracks.length;
    setCurrentTrackIndex(nextIndex);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(e => console.log("audio auto-play blocked", e));
    }
  }, [currentTrackIndex]);

  // game logic
  const moveSnake = useCallback(() => {
    if (isGameOver || isPaused) return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = {
        x: (head.x + direction.x + GRID_SIZE) % GRID_SIZE,
        y: (head.y + direction.y + GRID_SIZE) % GRID_SIZE
      };

      // self collision check
      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setIsGameOver(true);
        if (score > highScore) setHighScore(score);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // food check
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(prev => prev + 1);
        setFood({
          x: Math.floor(Math.random() * GRID_SIZE),
          y: Math.floor(Math.random() * GRID_SIZE)
        });
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, isGameOver, isPaused, score, highScore]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
          if (direction.y !== 1) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
          if (direction.y !== -1) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
          if (direction.x !== 1) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
          if (direction.x !== -1) setDirection({ x: 1, y: 0 });
          break;
        case ' ': // space to pause
          setIsPaused(prev => !prev);
          break;
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!touchStart.current) return;
      
      const touchEnd = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
      const dx = touchEnd.x - touchStart.current.x;
      const dy = touchEnd.y - touchStart.current.y;
      
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      
      if (Math.max(absX, absY) > 30) { // threshold
        if (absX > absY) {
          // horizontal
          if (dx > 0 && direction.x !== -1) setDirection({ x: 1, y: 0 });
          else if (dx < 0 && direction.x !== 1) setDirection({ x: -1, y: 0 });
        } else {
          // vertical
          if (dy > 0 && direction.y !== -1) setDirection({ x: 0, y: 1 });
          else if (dy < 0 && direction.y !== 1) setDirection({ x: 0, y: -1 });
        }
        
        // resume if paused on swipe
        if (isPaused && !isGameOver) setIsPaused(false);
      }
      touchStart.current = null;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', handleTouchStart, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [direction, isPaused, isGameOver]);

  useEffect(() => {
    const gameLoop = setInterval(moveSnake, 150 - Math.min(score * 2, 80)); // speed up slightly with score
    return () => clearInterval(gameLoop);
  }, [moveSnake, score]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setIsGameOver(false);
    setIsPaused(false);
  };

  return (
    <div className="flex flex-col items-center justify-center p-4 pt-20 md:pt-4 min-h-screen lowercase relative">
      <audio 
        ref={audioRef} 
        src={tracks[currentTrackIndex].url} 
        onEnded={skipTrack}
      />

      {/* mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 p-3 flex justify-between items-center z-30 bg-[#f4f1ea]/80 backdrop-blur-md border-b border-gray-200/50">
        <span className="text-[10px] opacity-30 tracking-tight font-bold">snake.paper</span>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsPaused(prev => !prev)}
            className="paper pencil-border px-2 py-1 flex items-center gap-1 active:scale-90 text-[#444] shadow-sm bg-white"
          >
            {isPaused ? <Play size={12} fill="currentColor" /> : <Pause size={12} fill="currentColor" />}
            <span className="text-xs font-bold">{isPaused ? 'play' : 'pause'}</span>
          </button>
          <div className="paper pencil-border px-3 py-1 rotate-3 shadow-md bg-white">
            <span className="text-sm font-bold">score: {score}</span>
          </div>
        </div>
      </div>

      {/* header */}
      <div className="mb-8 text-center max-w-md w-full">
        <h1 className="text-4xl mb-4 font-bold opacity-80 decoration-slice underline underline-offset-4 decoration-gray-400">
          snake, on paper
        </h1>
      </div>

      <div className="flex flex-col md:flex-row gap-8 items-start w-full max-w-5xl">
        
        {/* music player panel */}
        <div className="w-full md:w-64 paper pencil-border p-6 pencil-shadow order-2 md:order-1 self-stretch md:self-start rotate-[-1deg]">
          <div className="flex items-center gap-2 mb-4 opacity-70">
            <Music size={18} />
            <span className="text-xl">mixtape</span>
          </div>
          
          <div className="mb-6 h-12 overflow-hidden">
            <p className="text-xs opacity-50 mb-1">tracked:</p>
            <AnimatePresence mode="wait">
              <motion.p 
                key={currentTrackIndex}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="text-lg font-medium leading-tight"
              >
                {tracks[currentTrackIndex].title}
              </motion.p>
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-center gap-6">
            <button 
              onClick={togglePlay}
              className="p-3 transition-all hover:scale-110 active:scale-95 text-[#444] pencil-border rounded-full"
            >
              {isPlaying ? <Pause size={28} /> : <Play size={28} />}
            </button>
            <button 
              onClick={skipTrack}
              className="p-3 transition-all hover:scale-110 active:scale-95 text-[#444] opacity-70 hover:opacity-100"
            >
              <SkipForward size={24} />
            </button>
          </div>
          
          <div className="mt-8 pt-4 border-t border-gray-200 border-dashed">
            <p className="text-[10px] opacity-40 leading-relaxed italic">
              all tracks are placeholders for your imaginary sketched sounds.
            </p>
          </div>
        </div>

        {/* game window */}
        <div className="flex-1 w-full order-1 md:order-2 flex flex-col items-center">
          <div 
            className="relative paper pencil-border p-2 pencil-shadow overflow-hidden bg-[#fffdf5] mb-6 touch-none"
            style={{ touchAction: 'none' }}
          >
            <div 
              className="grid gap-0"
              style={{ 
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                width: 'min(85vw, 400px)',
                height: 'min(85vw, 400px)'
              }}
            >
              {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
                const x = i % GRID_SIZE;
                const y = Math.floor(i / GRID_SIZE);
                const isSnake = snake.some(s => s.x === x && s.y === y);
                const isHead = snake[0].x === x && snake[0].y === y;
                const isFood = food.x === x && food.y === y;

                return (
                  <div 
                    key={i} 
                    className="flex items-center justify-center relative border-[0.5px] border-gray-100/30"
                  >
                    {isSnake && (
                      <motion.div 
                        layoutId={`snake-${x}-${y}`}
                        className={`w-full h-full ${isHead ? 'bg-[#333]' : 'bg-[#555]'} rounded-sm scale-95`}
                        style={{ 
                          borderRadius: isHead ? '2px' : '4px',
                          opacity: isHead ? 1 : 0.7 - (snake.findIndex(s => s.x === x && s.y === y) / snake.length) * 0.4
                        }}
                      />
                    )}
                    {isFood && (
                      <motion.div 
                        initial={{ scale: 0 }}
                        animate={{ scale: [0.8, 1.2, 1] }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                        className="w-4/5 h-4/5 bg-[#b22222] opacity-80"
                        style={{
                          borderRadius: '60% 40% 70% 30% / 40% 60% 30% 70%' // intentional rough blob
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* game overlays */}
            <AnimatePresence>
              {(isGameOver || isPaused) && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex flex-col items-center justify-center z-10 p-4"
                >
                  {isGameOver ? (
                    <div className="text-center">
                      <h2 className="text-4xl font-bold mb-2 text-red-900/60 leading-none">game over.</h2>
                      <p className="mb-6 opacity-70">too much paper ink?</p>
                      <button 
                        onClick={resetGame}
                        className="px-8 py-3 pencil-border bg-white text-xl hover:bg-gray-50 transition-all active:scale-95"
                      >
                        try again
                      </button>
                    </div>
                  ) : (
                    <div className="text-center">
                      <h2 className="text-4xl font-bold mb-4 opacity-40">paused.</h2>
                      <button 
                        onClick={() => setIsPaused(false)}
                        className="px-8 py-3 pencil-border bg-white text-xl hover:bg-gray-50 transition-all active:scale-95"
                      >
                        resume sketch
                      </button>
                      <p className="mt-4 text-xs opacity-30">or press [space]</p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          {/* game footer instructions */}
          <p className="text-sm opacity-40 italic text-center">
            use arrow keys to move. reach for the red marks.
          </p>
        </div>

        {/* score panel */}
        <div className="w-full md:w-64 flex flex-col gap-8 order-3">
          <div className="paper pencil-border p-6 pencil-shadow self-stretch md:self-start rotate-[1.5deg]">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2 opacity-70">
                <Trophy size={18} />
                <span className="text-xl">stats</span>
              </div>
              <button 
                onClick={() => setIsPaused(prev => !prev)}
                className="pencil-border px-2 py-1 text-xs hover:bg-gray-50 active:scale-95 transition-all flex items-center gap-1"
              >
                {isPaused ? <Play size={10} fill="currentColor" /> : <Pause size={10} fill="currentColor" />}
                {isPaused ? 'play' : 'pause'}
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <p className="text-xs opacity-50 mb-0">curr. score</p>
                <p className="text-5xl font-bold">{score}</p>
              </div>
              <div className="pt-4 border-t border-gray-200 border-dashed">
                <p className="text-xs opacity-50 mb-0">best run</p>
                <p className="text-3xl font-bold opacity-60">{highScore}</p>
              </div>
            </div>
            
            <div className="mt-12 flex flex-col items-center opacity-20">
               <div className="w-12 h-12 border-2 border-current rounded-full flex items-center justify-center rotate-12">
                 <span className="text-xs font-bold">100%</span>
               </div>
               <p className="text-[8px] mt-1 uppercase tracking-widest">pure graphite</p>
            </div>
          </div>

          <div className="paper pencil-border p-5 pencil-shadow rotate-[-0.5deg] bg-[#fdfdfd]">
            <div className="flex items-center gap-2 mb-3 opacity-60">
              <HelpCircle size={16} />
              <span className="text-lg">quick tips</span>
            </div>
            <ul className="text-sm space-y-2 opacity-70 list-disc list-inside marker:text-gray-400">
              <li>swipe or use arrows to move.</li>
              <li>hit [space] to pause the sketch.</li>
              <li>avoid biting your own ink tail.</li>
              <li>click the music icons for tunes.</li>
              <li>the faster you eat, the faster it gets.</li>
            </ul>
          </div>
        </div>
      </div>
      
      {/* footer credits */}
      <div className="mt-12 opacity-30 text-[10px] tracking-widest uppercase">
        handwritten with react & simplicity &bull; 2024
      </div>

    </div>
  );
}

