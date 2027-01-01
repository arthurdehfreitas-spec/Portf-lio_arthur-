import { memo, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';

interface Scene {
  id: string;
  durationMs: number;
}

const SCENES: Scene[] = [
  { id: 'name', durationMs: 3400 },
  { id: 'age', durationMs: 3400 },
  { id: 'electronics', durationMs: 3800 },
  { id: 'electrotechnics', durationMs: 3800 },
  { id: 'ifsp', durationMs: 4000 },
];

const TOTAL_DURATION_MS = SCENES.reduce((acc, s) => acc + s.durationMs, 0);
const FLUID_EASE = [0.22, 1, 0.36, 1] as const;

function getSceneAt(elapsedMs: number): number {
  let cursor = 0;
  for (let i = 0; i < SCENES.length; i++) {
    cursor += SCENES[i].durationMs;
    if (elapsedMs < cursor) return i;
  }
  return SCENES.length - 1;
}

interface ArthurBioReelProps {
  paused?: boolean;
  resetKey?: number;
}

function ArthurBioReel({
  paused = false,
  resetKey = 0,
}: ArthurBioReelProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(containerRef, { amount: 0.35 });
  const [activeIndex, setActiveIndex] = useState(0);
  const elapsedRef = useRef(0);
  const activeIndexRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);

  // Start cleanly from the beginning when arriving on Page 2 or when Movie Mode restarts it
  useEffect(() => {
    if (isInView || resetKey > 0) {
      elapsedRef.current = 0;
      activeIndexRef.current = 0;
      setActiveIndex(0);
      lastFrameRef.current = null;
    }
  }, [isInView, resetKey]);

  // Only tick when Page 2 is actually visible, and only trigger a React render on scene boundaries
  useEffect(() => {
    if (paused || !isInView) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = Math.min(100, now - lastFrameRef.current);
      lastFrameRef.current = now;

      elapsedRef.current = (elapsedRef.current + delta) % TOTAL_DURATION_MS;
      const nextIndex = getSceneAt(elapsedRef.current);
      if (nextIndex !== activeIndexRef.current) {
        activeIndexRef.current = nextIndex;
        setActiveIndex(nextIndex);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isInView, paused]);

  const activeScene = SCENES[activeIndex].id;

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Vídeo de apresentação de Arthur"
      className="relative w-full max-w-[680px] sm:max-w-[740px] md:max-w-[800px] lg:max-w-[860px] aspect-[4/3] sm:aspect-[16/10] min-h-[290px] sm:min-h-0 max-h-[76dvh] sm:max-h-[82vh] rounded-2xl overflow-hidden bg-[#FAF8F5] text-[#1E352F] select-none ring-1 ring-[#C8A98E]/30"
    >
      {/* Subtle top-left editorial label */}
      <div className="absolute top-4 left-5 sm:top-6 sm:left-7 z-20 text-[10px] tracking-[0.22em] uppercase text-[#9A7A5E] font-medium">
        Sobre mim
      </div>

      {/* Main kinetic typography stage (plays continuously in loop) */}
      <div className="relative z-10 w-full h-full flex items-center justify-center px-6 pt-11 pb-6 sm:px-14 sm:py-0">
        <AnimatePresence mode="wait">
          {activeScene === 'name' && (
            <motion.div
              key="name"
              initial={{ opacity: 0, y: 14, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, filter: 'blur(8px)' }}
              transition={{ duration: 0.65, ease: FLUID_EASE }}
              className="flex flex-col items-center text-center"
            >
              <span className="text-[11px] sm:text-xs tracking-[0.28em] uppercase text-[#1E352F]/60 mb-3 font-medium">
                Olá, meu nome é
              </span>
              <h2 className="font-display text-[clamp(3.1rem,9vw,6.8rem)] leading-none tracking-tight text-[#1E352F]">
                ARTHUR
              </h2>
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.9, delay: 0.25, ease: FLUID_EASE }}
                className="w-12 h-px bg-[#C8A98E] mt-5 origin-center"
              />
            </motion.div>
          )}

          {activeScene === 'age' && (
            <motion.div
              key="age"
              initial={{ opacity: 0, y: 14, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, filter: 'blur(8px)' }}
              transition={{ duration: 0.65, ease: FLUID_EASE }}
              className="flex flex-col items-center text-center"
            >
              <span className="text-[11px] sm:text-xs tracking-[0.28em] uppercase text-[#1E352F]/60 mb-2 font-medium">
                Tenho
              </span>
              <h2 className="font-display text-[clamp(2.9rem,8.5vw,6.4rem)] leading-none tracking-tight text-[#1E352F]">
                19 ANOS
              </h2>
            </motion.div>
          )}

          {activeScene === 'electronics' && (
            <motion.div
              key="electronics"
              initial={{ opacity: 0, y: 14, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, filter: 'blur(8px)' }}
              transition={{ duration: 0.65, ease: FLUID_EASE }}
              className="flex flex-col items-center text-center"
            >
              {/* Minimalist animated circuit trace motif */}
              <svg
                viewBox="0 0 120 20"
                fill="none"
                className="w-24 h-4 mb-4 text-[#C8A98E]"
                aria-hidden="true"
              >
                <motion.path
                  d="M 4 10 H 34 L 44 3 H 76 L 86 10 H 116"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 1.1, ease: FLUID_EASE }}
                />
                <circle cx="4" cy="10" r="2" fill="currentColor" fillOpacity="0.9" />
                <circle cx="116" cy="10" r="2" fill="currentColor" fillOpacity="0.9" />
              </svg>
              <span className="text-[11px] sm:text-xs tracking-[0.26em] uppercase text-[#1E352F]/60 mb-2 font-medium">
                Formado em
              </span>
              <h2 className="font-display text-[clamp(2.15rem,5.8vw,4.5rem)] leading-[0.98] tracking-tight text-[#1E352F]">
                TÉCNICO EM
                <br />
                ELETRÔNICA
              </h2>
            </motion.div>
          )}

          {activeScene === 'electrotechnics' && (
            <motion.div
              key="electrotechnics"
              initial={{ opacity: 0, y: 14, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, filter: 'blur(8px)' }}
              transition={{ duration: 0.65, ease: FLUID_EASE }}
              className="flex flex-col items-center text-center"
            >
              {/* Minimalist animated waveform / energy line */}
              <svg
                viewBox="0 0 120 22"
                fill="none"
                className="w-24 h-4 mb-4 text-[#C8A98E]"
                aria-hidden="true"
              >
                <motion.path
                  d="M 4 11 Q 18 2, 32 11 T 60 11 T 88 11 T 116 11"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 1.1, ease: FLUID_EASE }}
                />
              </svg>
              <span className="text-[11px] sm:text-xs tracking-[0.26em] uppercase text-[#1E352F]/60 mb-2 font-medium">
                E também em
              </span>
              <h2 className="font-display text-[clamp(2.05rem,5.8vw,4.5rem)] leading-[0.98] tracking-tight text-[#1E352F]">
                TÉCNICO EM
                <br />
                ELETROTÉCNICA
              </h2>
            </motion.div>
          )}

          {activeScene === 'ifsp' && (
            <motion.div
              key="ifsp"
              initial={{ opacity: 0, y: 14, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, filter: 'blur(8px)' }}
              transition={{ duration: 0.65, ease: FLUID_EASE }}
              className="flex flex-col items-center text-center"
            >
              <span className="text-[11px] sm:text-xs tracking-[0.28em] uppercase text-[#1E352F]/60 mb-2.5 font-medium">
                Pelo
              </span>
              <h2 className="font-display text-[clamp(1.95rem,5.5vw,4.3rem)] leading-[0.98] tracking-tight text-[#1E352F]">
                INSTITUTO FEDERAL
                <br />
                DE TUPÃ
              </h2>
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.85, delay: 0.2, ease: FLUID_EASE }}
                className="w-10 h-px bg-[#C8A98E] my-4 origin-center"
              />
              <span className="text-[10px] sm:text-[11px] tracking-[0.24em] uppercase text-[#9A7A5E] font-medium">
                IFSP · Câmpus Tupã
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default memo(ArthurBioReel);
