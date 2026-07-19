import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Music2 } from 'lucide-react';
import photo from '@assets/ja_daltas_1784481050950.jpg';

// Ambient romantic melody using Web Audio API — no external URL needed
function createAmbientPlayer() {
  const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.18;
  masterGain.connect(ctx.destination);

  // Soft reverb via convolver simulation using delay+feedback
  const delay = ctx.createDelay(2);
  delay.delayTime.value = 0.45;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.35;
  const delayGain = ctx.createGain();
  delayGain.gain.value = 0.3;
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(delayGain);
  delayGain.connect(masterGain);

  // Romantic waltz-like note sequence in C major (Hz values)
  const notes = [
    261.63, 329.63, 392.00, 329.63, // C E G E
    293.66, 349.23, 440.00, 349.23, // D F A F
    261.63, 329.63, 392.00, 523.25, // C E G C5
    246.94, 293.66, 369.99, 293.66, // B D F# D
  ];

  let noteIndex = 0;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  function playNote() {
    const freq = notes[noteIndex % notes.length];
    noteIndex++;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;

    // Soft harmonic layer
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = freq * 2.005; // slight detune for warmth

    const env = ctx.createGain();
    env.gain.setValueAtTime(0, ctx.currentTime);
    env.gain.linearRampToValueAtTime(0.7, ctx.currentTime + 0.12);
    env.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.8);

    osc.connect(env);
    osc2.connect(env);
    env.connect(masterGain);
    env.connect(delay);

    osc.start(ctx.currentTime);
    osc2.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 2);
    osc2.stop(ctx.currentTime + 2);

    timeoutId = setTimeout(playNote, 700);
  }

  return {
    start() {
      if (ctx.state === 'suspended') ctx.resume();
      noteIndex = 0;
      playNote();
    },
    stop() {
      if (timeoutId) clearTimeout(timeoutId);
      masterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      setTimeout(() => {
        masterGain.gain.value = 0.18;
      }, 1200);
    },
    close() {
      if (timeoutId) clearTimeout(timeoutId);
      ctx.close();
    },
  };
}

const Lily = ({ className, style }: { className?: string; style?: React.CSSProperties }) => (
  <svg viewBox="0 0 100 100" className={className} style={style} fill="currentColor">
    <path d="M50,15 C60,35 85,40 85,40 C85,40 65,60 50,85 C35,60 15,40 15,40 C15,40 40,35 50,15 Z" />
  </svg>
);

const Lilies = () => {
  const lilies = useMemo(() => {
    return Array.from({ length: 18 }).map((_, i) => ({
      id: i,
      size: 40 + Math.random() * 80,
      left: Math.random() * 100,
      top: Math.random() * 100,
      rotate: Math.random() * 360,
      blur: Math.random() > 0.7 ? 1 + Math.random() * 2 : 0,
    }));
  }, []);

  return (
    <>
      {lilies.map((lily) => (
        <Lily
          key={`lily-${lily.id}`}
          className="absolute text-white/25"
          style={{
            width: lily.size,
            height: lily.size,
            left: `${lily.left}vw`,
            top: `${lily.top}vh`,
            transform: `translate(-50%, -50%) rotate(${lily.rotate}deg)`,
            filter: lily.blur ? `blur(${lily.blur}px)` : 'none',
          }}
        />
      ))}
    </>
  );
};

const Petals = () => {
  const petals = useMemo(() => {
    return Array.from({ length: 12 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      driftX: (Math.random() - 0.5) * 40,
      duration: 12 + Math.random() * 10,
      delay: -(Math.random() * 10),
    }));
  }, []);

  return (
    <>
      {petals.map((petal) => (
        <div
          key={`petal-${petal.id}`}
          className="absolute w-3 h-3 md:w-4 md:h-4 bg-[#FFC8DD]/70 rounded-tl-[10px] rounded-br-[10px] shadow-sm animate-drift"
          style={{
            left: `${petal.left}vw`,
            '--drift-x': `${petal.driftX}vw`,
            '--duration': `${petal.duration}s`,
            '--delay': `${petal.delay}s`,
          } as React.CSSProperties}
        />
      ))}
    </>
  );
};

const Particles = () => {
  const particles = useMemo(() => {
    return Array.from({ length: 20 }).map((_, i) => ({
      id: i,
      size: 3 + Math.random() * 3,
      left: Math.random() * 100,
      top: Math.random() * 100,
      delay: -(Math.random() * 3),
      duration: 2 + Math.random() * 2,
    }));
  }, []);

  return (
    <>
      {particles.map((p) => (
        <div
          key={`particle-${p.id}`}
          className="absolute rounded-full animate-glimmer bg-[#FFACC7]"
          style={{
            width: `${p.size}px`,
            height: `${p.size}px`,
            left: `${p.left}vw`,
            top: `${p.top}vh`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </>
  );
};

const Background = () => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 1, delay: 0.5 }}
    className="fixed inset-0 bg-gradient-to-br from-[#FFD6E0] via-[#FFACC7] to-[#FFC8DD] -z-10 overflow-hidden pointer-events-none"
  >
    <Lilies />
    <Particles />
    <Petals />
  </motion.div>
);

const MusicButton = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const playerRef = useRef<ReturnType<typeof createAmbientPlayer> | null>(null);

  useEffect(() => {
    return () => {
      playerRef.current?.close();
    };
  }, []);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      playerRef.current?.stop();
    } else {
      if (!playerRef.current) {
        playerRef.current = createAmbientPlayer();
      }
      playerRef.current.start();
    }
    setIsPlaying(prev => !prev);
  }, [isPlaying]);

  return (
    <motion.button
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 3.5, duration: 0.5, type: "spring" }}
      onClick={togglePlay}
      className={`fixed bottom-6 right-6 md:bottom-8 md:right-8 z-50 w-14 h-14 rounded-full bg-white/60 backdrop-blur-md shadow-[0_4px_15px_rgba(194,24,91,0.2)] flex items-center justify-center text-[#C2185B] transition-all hover:bg-white/90 hover:scale-105 ${
        isPlaying ? 'animate-pulse-heart' : ''
      }`}
      aria-label="Toggle music"
    >
      <Music2 size={24} strokeWidth={2} />
    </motion.button>
  );
};

const Content = () => {
  return (
    <main className="flex-1 flex flex-col items-center justify-center w-full max-w-5xl z-10 mx-auto px-4 md:px-8 py-10">
      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 1.5, ease: "easeOut" }}
        className="font-script text-[4.5rem] md:text-8xl lg:text-[7.5rem] leading-tight text-[#C2185B] text-center drop-shadow-sm mb-10 md:mb-16 mt-4 md:mt-8"
      >
        I'm glad we met
      </motion.h1>

      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, delay: 2.2, type: "spring", bounce: 0.3 }}
        className="relative w-full flex justify-center items-center px-2"
      >
        <div className="animate-float">
          <div className="bg-white p-4 pb-14 md:p-6 md:pb-20 shadow-[0_20px_40px_-5px_rgba(0,0,0,0.15),0_10px_20px_-10px_rgba(0,0,0,0.1)] rounded-[2px] transform-gpu">
            <img 
              src={photo} 
              alt="Us" 
              className="block max-w-[85vw] max-h-[50vh] md:max-w-[65vw] md:max-h-[55vh] object-contain pointer-events-none" 
              style={{ width: 'auto', height: 'auto' }}
            />
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 2.8 }}
        className="mt-16 md:mt-24 mb-8 text-[#C2185B] text-3xl md:text-4xl animate-pulse-heart drop-shadow-sm flex items-center justify-center"
      >
        ♡
      </motion.div>
    </main>
  );
};

export default function App() {
  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col items-center justify-center selection:bg-pink-200">
      <Background />
      <Content />
      <MusicButton />
    </div>
  );
}
