import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cinemaAudio } from '../utils/cinemaAudio';

interface HeroIntroProps {
  onRevealHero: () => void;
  onComplete: () => void;
}

type Phase =
  | 'gate'
  | 'word1'
  | 'word2'
  | 'word3'
  | 'word4'
  | 'lead'
  | 'type'
  | 'zoom'
  | 'done';

const PART_MS = 2_000;
const FLUID_EASE = [0.22, 1, 0.36, 1] as const;

const WORD_PHASES: Record<
  'word1' | 'word2' | 'word3' | 'word4',
  { text: string; sizeClass: string }
> = {
  word1: {
    text: 'MARKETING',
    sizeClass: 'text-[clamp(2rem,8.5vw,4.3rem)] md:text-[clamp(2.6rem,5.2vw,4.3rem)]',
  },
  word2: {
    text: 'DESIGN',
    sizeClass: 'text-[clamp(2.5rem,10.5vw,5.8rem)] md:text-[clamp(3.6rem,7.2vw,5.8rem)]',
  },
  word3: {
    text: 'ESTRATÉGIA',
    sizeClass: 'text-[clamp(2.75rem,11.5vw,7.8rem)] md:text-[clamp(4.8rem,9.5vw,7.8rem)]',
  },
  word4: {
    text: 'CRIAÇÃO',
    sizeClass: 'text-[clamp(3.2rem,13.5vw,10.2rem)] md:text-[clamp(6rem,12.5vw,10.2rem)]',
  },
};

const SUFFIX_CHARS = Array.from(', BEM-VINDO.');

// Minimalist pre-entry sound gate + fluid optical-focus opening synced with Web Audio cinema soundscape
export default function HeroIntro({ onRevealHero, onComplete }: HeroIntroProps) {
  const [phase, setPhase] = useState<Phase>('gate');
  const [started, setStarted] = useState(false);

  const handleEnter = useCallback(
    (withSound: boolean) => {
      if (started) return;
      setStarted(true);
      cinemaAudio.startExperience(withSound);

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced) {
        onRevealHero();
        setPhase('done');
        onComplete();
        return;
      }

      setPhase('word1');
      cinemaAudio.playIntroCue('word1');
    },
    [onComplete, onRevealHero, started],
  );

  // Allow Enter or Space on the pre-entry gate to start with sound
  useEffect(() => {
    if (phase !== 'gate') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleEnter(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleEnter, phase]);

  // Run the synchronized opening timeline once the user clicks through the pre-entry gate
  useEffect(() => {
    if (!started) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(fn, ms));
    };

    // 2s per part with continuous overlapping optical flow + synced kinetic sound cues
    at(PART_MS * 1, () => {
      setPhase('word2');
      cinemaAudio.playIntroCue('word2');
    });
    at(PART_MS * 2, () => {
      setPhase('word3');
      cinemaAudio.playIntroCue('word3');
    });
    at(PART_MS * 3, () => {
      setPhase('word4');
      cinemaAudio.playIntroCue('word4');
    });

    // Smooth atmospheric transition into warm stone surface + "OLÁ"
    at(PART_MS * 4, () => {
      setPhase('lead');
      cinemaAudio.playIntroCue('lead');
    });

    // Seamless scale-down & soft character-by-character reveal of ", BEM-VINDO."
    at(PART_MS * 5, () => {
      setPhase('type');
      cinemaAudio.playIntroCue('type');
    });

    // Final scene: light background melts away while ONLY the letters float forward
    const zoomStart = PART_MS * 6;
    at(zoomStart, () => {
      setPhase('zoom');
      cinemaAudio.playIntroCue('zoom');
    });
    at(zoomStart + 550, () => onRevealHero());
    at(zoomStart + 1850, () => {
      setPhase('done');
      onComplete();
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [started, onRevealHero, onComplete]);

  if (phase === 'done') return null;

  const isGate = phase === 'gate';
  const isWordStage =
    phase === 'word1' || phase === 'word2' || phase === 'word3' || phase === 'word4';
  const isLightBackdropActive = phase === 'lead' || phase === 'type';
  const isGreetingVisible = phase === 'lead' || phase === 'type' || phase === 'zoom';

  return (
    <motion.div
      aria-hidden={!isGate}
      initial={{ opacity: 1 }}
      animate={{ opacity: phase === 'zoom' ? 0 : 1 }}
      transition={
        phase === 'zoom'
          ? { duration: 1.55, delay: 0.25, ease: FLUID_EASE }
          : { duration: 0.4 }
      }
      className={`absolute inset-0 z-40 overflow-hidden select-none flex items-center justify-center px-6 ${
        isGate ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      {/* Stationary dark base (dissolves cleanly in final zoom so main Hero shines through) */}
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: phase === 'zoom' ? 0 : 1 }}
        transition={{ duration: 1.1, ease: FLUID_EASE }}
        className="absolute inset-0 bg-[#1E352F]"
      />

      {/* Stationary warm off-white backdrop — NEVER scales/comes forward, softly fades away in place */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: isLightBackdropActive ? 1 : 0 }}
        transition={{
          duration: phase === 'zoom' ? 0.85 : 1.05,
          ease: FLUID_EASE,
        }}
        className="absolute inset-0 bg-[#FAF8F5]"
      />

      {/* Minimalist Pre-Entry Cinema Sound Gate */}
      <AnimatePresence>
        {isGate && (
          <motion.div
            key="cinema-gate"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, filter: 'blur(10px)' }}
            transition={{ duration: 0.75, ease: FLUID_EASE }}
            className="relative z-20 flex flex-col items-center text-center"
          >
            <span className="text-[10px] sm:text-[11px] tracking-[0.34em] uppercase text-[#C8A98E] mb-7">
              Arthur · Portfólio
            </span>

            <button
              type="button"
              onClick={() => handleEnter(true)}
              className="group inline-flex items-center gap-4 pl-5 pr-7 py-3.5 rounded-full border border-[#C8A98E]/50 bg-[#C8A98E]/[0.08] hover:bg-[#FAF8F5] hover:border-[#FAF8F5] text-[#FAF8F5] hover:text-[#1E352F] transition-all duration-300"
            >
              {/* Animated minimalist 3-bar sound icon (GPU scaleY, zero layout recalc) */}
              <span
                aria-hidden="true"
                className="flex items-end justify-center gap-[3px] h-3.5 w-4 text-[#C8A98E] group-hover:text-[#1E352F] transition-colors duration-300"
              >
                <motion.span
                  animate={{ scaleY: [0.35, 1, 0.45] }}
                  transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-[2px] h-full origin-bottom rounded-full bg-current will-change-transform"
                />
                <motion.span
                  animate={{ scaleY: [0.9, 0.4, 1] }}
                  transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-[2px] h-full origin-bottom rounded-full bg-current will-change-transform"
                />
                <motion.span
                  animate={{ scaleY: [0.45, 0.85, 0.35] }}
                  transition={{ duration: 1.25, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-[2px] h-full origin-bottom rounded-full bg-current will-change-transform"
                />
              </span>

              <span className="text-[11px] sm:text-xs tracking-[0.26em] uppercase font-medium">
                Iniciar experiência
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleEnter(false)}
              className="mt-5 text-[10px] tracking-[0.22em] uppercase text-[#C8A98E]/65 hover:text-[#FAF8F5] transition-colors duration-300"
            >
              Entrar sem som
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Overlapping optical cross-focus for the 4 dark-stage words (zero dead gap) */}
      <AnimatePresence>
        {isWordStage && (
          <motion.span
            key={phase}
            initial={{ opacity: 0, scale: 0.92, y: 18, filter: 'blur(12px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 1.08, y: -18, filter: 'blur(12px)' }}
            transition={{ duration: 0.95, ease: FLUID_EASE }}
            className={`absolute z-10 font-display tracking-tight text-[#FAF8F5] leading-none will-change-transform ${WORD_PHASES[phase].sizeClass}`}
          >
            {WORD_PHASES[phase].text}
          </motion.span>
        )}
      </AnimatePresence>

      {/* ONLY the letters come forward gently while dissolving into the main Hero */}
      <AnimatePresence>
        {isGreetingVisible && (
          <motion.div
            key="greeting-stage"
            initial={{ opacity: 0, scale: 1.55, filter: 'blur(14px)', color: '#1E352F' }}
            animate={
              phase === 'lead'
                ? { opacity: 1, scale: 1.65, filter: 'blur(0px)', color: '#1E352F' }
                : phase === 'type'
                  ? { opacity: 1, scale: 1, filter: 'blur(0px)', color: '#1E352F' }
                  : {
                      opacity: 0,
                      scale: 2.15,
                      filter: 'blur(16px)',
                      color: 'rgba(250, 248, 245, 0.55)',
                    }
            }
            transition={
              phase === 'zoom'
                ? { duration: 1.55, ease: [0.25, 0.1, 0.25, 1] }
                : { duration: 1.15, ease: FLUID_EASE }
            }
            className="relative z-10 flex items-baseline justify-center whitespace-nowrap will-change-transform origin-center font-display tracking-tight text-[clamp(2.05rem,9.2vw,9.2rem)] leading-none"
          >
            <span>OLÁ</span>

            <motion.span
              initial={false}
              animate={{
                maxWidth: phase === 'type' || phase === 'zoom' ? '14ch' : '0ch',
                opacity: phase === 'type' || phase === 'zoom' ? 1 : 0,
              }}
              transition={{ duration: 1.05, ease: FLUID_EASE }}
              className="inline-flex overflow-hidden align-baseline"
            >
              {SUFFIX_CHARS.map((char, index) => (
                <motion.span
                  key={index}
                  initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
                  animate={
                    phase === 'type' || phase === 'zoom'
                      ? { opacity: 1, y: 0, filter: 'blur(0px)' }
                      : { opacity: 0, y: 12, filter: 'blur(6px)' }
                  }
                  transition={{
                    duration: 0.55,
                    delay: phase === 'type' ? 0.18 + index * 0.055 : 0,
                    ease: FLUID_EASE,
                  }}
                  className="inline-block whitespace-pre"
                >
                  {char}
                </motion.span>
              ))}
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
