import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Music2 } from 'lucide-react';
import photo from '@assets/ja_daltas_1784481050950.jpg';
import lilyImg from '@assets/image_1784482567130.png';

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

// Static scatter data — stable across renders, no random calls at runtime
// Each entry: [left%, top%, sizePx, rotateDeg, opacity, blurPx, flipX, flipY]
const LILY_DATA: [number,number,number,number,number,number,boolean,boolean][] = [
  [  8, 12,  95,  15, 0.28, 0,   false, false],
  [ 22, 78, 150, 220, 0.33, 0,   true,  false],
  [ 88,  8, 105,  75, 0.25, 0,   false, true ],
  [ 75, 55, 175, 310, 0.30, 2.5, true,  false],
  [ 45,  4,  65, 140, 0.24, 0,   false, false],
  [  4, 60, 180,  42, 0.35, 0,   true,  true ],
  [ 60, 86, 110, 275, 0.28, 1.0, false, false],
  [ 92, 35, 155, 190, 0.30, 0,   false, true ],
  [ 35, 42,  82, 328, 0.24, 0,   true,  false],
  [ 18, 30, 170,  88, 0.32, 2.0, false, false],
  [ 70, 20,  55, 200, 0.25, 0,   true,  false],
  [ 50, 68, 125,  55, 0.29, 0,   false, true ],
  [ -4, 45, 185, 165, 0.22, 0,   true,  false],
  [103, 70,  85, 340, 0.27, 0,   false, false],
  [ 28, 96, 160, 110, 0.34, 1.5, true,  true ],
  [ 82, 90, 105, 260, 0.26, 0,   false, false],
  [ 10, 88,  65,  30, 0.30, 2.2, true,  false],
  [ 65, 48, 160, 295, 0.23, 0,   false, true ],
  [ 40, 24,  88, 150, 0.29, 0,   true,  false],
  [ 95, 14, 115,  70, 0.27, 0,   false, true ],
];

/**
 * Load the lily PNG into a canvas, chroma-key out the mint-green background,
 * then return a data-URL of the transparent-background lily.
 * We sample the top-left corner as the "key colour" and erase pixels within
 * a Euclidean distance threshold in RGB space — this is robust to soft edges.
 */
function useBgRemovedLily(): string {
  const [dataUrl, setDataUrl] = useState('');
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width  = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const id = ctx.getImageData(0, 0, img.width, img.height);
      const d  = id.data;

      // Sample the background colour from a 5×5 patch in the top-left corner
      let sumR = 0, sumG = 0, sumB = 0, n = 0;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          const o = (r * img.width + c) * 4;
          sumR += d[o]; sumG += d[o+1]; sumB += d[o+2]; n++;
        }
      }
      const keyR = sumR / n, keyG = sumG / n, keyB = sumB / n;

      // Erase pixels whose RGB distance to the key colour is within the threshold.
      // Use a soft falloff (feathering) to preserve petal-edge anti-aliasing.
      const hardThresh = 28;   // fully transparent within this distance
      const softThresh = 52;   // blend toward transparent out to this distance
      for (let i = 0; i < d.length; i += 4) {
        const dr = d[i]   - keyR;
        const dg = d[i+1] - keyG;
        const db = d[i+2] - keyB;
        const dist = Math.sqrt(dr*dr + dg*dg + db*db);
        if (dist < hardThresh) {
          d[i+3] = 0;
        } else if (dist < softThresh) {
          // Feather the edge
          const t = (dist - hardThresh) / (softThresh - hardThresh);
          d[i+3] = Math.round(d[i+3] * t);
        }
      }
      ctx.putImageData(id, 0, 0);
      setDataUrl(canvas.toDataURL('image/png'));
    };
    img.crossOrigin = 'anonymous';
    img.src = lilyImg;
  }, []);
  return dataUrl;
}

const Lilies = () => {
  const lilyDataUrl = useBgRemovedLily();

  // Don't render until the background has been removed
  if (!lilyDataUrl) return null;

  return (
    <>
      {LILY_DATA.map(([left, top, size, rotate, opacity, blur, flipX, flipY], i) => {
        const imgFlip = [flipX && 'scaleX(-1)', flipY && 'scaleY(-1)'].filter(Boolean).join(' ') || 'none';
        return (
          <div
            key={`lily-${i}`}
            className="absolute pointer-events-none"
            style={{
              width:     size,
              height:    size,
              left:      `${left}%`,
              top:       `${top}%`,
              transform: `translate(-50%, -50%) rotate(${rotate}deg)`,
              opacity,
            }}
          >
            <img
              src={lilyDataUrl}
              alt=""
              aria-hidden="true"
              style={{
                width:     '100%',
                height:    '100%',
                objectFit: 'contain',
                display:   'block',
                transform: imgFlip,
                // Tint the cream-white petals into a soft blush-rose so they
                // read gently against the pink page background
                filter: `sepia(0.55) hue-rotate(320deg) saturate(2.8) brightness(0.82)${blur ? ` blur(${blur}px)` : ''}`,
              }}
            />
          </div>
        );
      })}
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
