import { memo, useCallback, useState } from 'react';
import { motion } from 'framer-motion';
import HeroIntro from './HeroIntro';

interface HeroProps {
  onHeroReveal?: () => void;
  onStartMovie?: () => void;
  onStartExplore?: () => void;
  isCinemaLaunching?: boolean;
}

function Hero({
  onHeroReveal,
  onStartMovie,
  onStartExplore,
  isCinemaLaunching = false,
}: HeroProps) {
  const [heroVisible, setHeroVisible] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  const handleRevealHero = useCallback(() => {
    setHeroVisible(true);
    onHeroReveal?.();
  }, [onHeroReveal]);

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
  }, []);

  return (
    <section className="relative h-[100dvh] w-screen shrink-0 overflow-hidden">
      {!introDone && (
        <HeroIntro
          onRevealHero={handleRevealHero}
          onComplete={handleIntroComplete}
        />
      )}

      <div className="relative z-10 h-full flex items-center px-5 sm:px-6 md:px-12 lg:px-16">
        <div className="w-full max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-8 sm:gap-10 md:gap-12">
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 16, filter: 'blur(8px)' }}
            animate={
              isCinemaLaunching
                ? { opacity: 0, scale: 0.94, y: 0, filter: 'blur(10px)' }
                : heroVisible
                  ? { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }
                  : { opacity: 0, scale: 0.98, y: 16, filter: 'blur(8px)' }
            }
            transition={{
              duration: isCinemaLaunching ? 0.65 : 1.5,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="origin-left will-change-transform"
          >
            <h1 className="font-display leading-none tracking-tighter text-[15vw] sm:text-[12vw] md:text-hero">
              <span className="block text-[#C8A98E]">TECNOLOGIA</span>
              <span className="block text-[#FAF8F5]">MARKETING</span>
              <span className="block text-[#FAF8F5]">E DESIGN</span>
            </h1>
          </motion.div>

          {/* Two explicit entry choices positioned in the right open space */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={
              isCinemaLaunching
                ? { opacity: 0, scale: 0.96, y: 6, filter: 'blur(6px)' }
                : heroVisible
                  ? { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }
                  : { opacity: 0, y: 12 }
            }
            transition={{
              duration: isCinemaLaunching ? 0.55 : 0.9,
              delay: isCinemaLaunching ? 0 : 0.45,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="flex flex-col items-start md:items-center gap-3.5 md:pr-8 lg:pr-20 shrink-0"
          >
            <button
              type="button"
              onClick={onStartMovie}
              disabled={!heroVisible}
              className="group inline-flex items-center gap-3.5 pl-4 pr-6 py-3 rounded-full border border-[#C8A98E]/50 bg-[#C8A98E]/[0.08] hover:bg-[#FAF8F5] hover:border-[#FAF8F5] text-[#FAF8F5] hover:text-[#1E352F] transition-all duration-300"
            >
              <span className="w-7 h-7 rounded-full bg-[#C8A98E] text-[#1E352F] group-hover:bg-[#1E352F] group-hover:text-[#C8A98E] flex items-center justify-center transition-colors duration-300">
                <svg
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  className="w-3 h-3 ml-0.5"
                  aria-hidden="true"
                >
                  <path d="M4 3 13 8 4 13V3Z" />
                </svg>
              </span>
              <span className="text-xs tracking-[0.24em] uppercase font-medium">
                Assistir história
              </span>
            </button>

            <button
              type="button"
              onClick={onStartExplore}
              disabled={!heroVisible}
              className="group inline-flex items-center gap-2 px-4 py-2 rounded-full text-[11px] tracking-[0.22em] uppercase text-[#C8A98E]/80 hover:text-[#FAF8F5] transition-colors duration-300"
            >
              <span>Role para explorar</span>
              <span
                aria-hidden="true"
                className="transition-transform duration-300 group-hover:translate-x-1"
              >
                →
              </span>
            </button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default memo(Hero);
