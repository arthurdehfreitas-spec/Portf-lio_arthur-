import { memo, useEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';

interface Specialty {
  id: string;
  number: string;
  title: string;
  headline: string;
  summary: string;
  tags: string[];
  videoSrc?: string;
  visual: ReactNode;
}

const FLUID_EASE = [0.22, 1, 0.36, 1] as const;

const SPECIALTIES: Specialty[] = [
  {
    id: 'marketing',
    number: '01',
    title: 'Estratégia & Marketing',
    headline: 'ESTRATÉGIA QUE CONVERTE',
    summary:
      'Posicionamento claro, leitura de público e campanhas pensadas para gerar atenção e resultado.',
    tags: ['Posicionamento', 'Campanhas', 'Funil'],
    visual: (
      <svg
        viewBox="0 0 220 72"
        fill="none"
        className="w-48 sm:w-56 h-16 text-[#1E352F]"
        aria-hidden="true"
      >
        <line x1="12" y1="60" x2="208" y2="60" stroke="currentColor" strokeOpacity="0.16" />
        <motion.path
          d="M 16 54 C 54 52, 74 36, 110 38 C 146 40, 168 18, 204 12"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.4, ease: FLUID_EASE }}
        />
        <motion.circle
          cx="204"
          cy="12"
          r="3.5"
          fill="currentColor"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 1.3, 1], opacity: 1 }}
          transition={{ duration: 0.6, delay: 1.1, ease: FLUID_EASE }}
        />
        <motion.circle
          cx="204"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeWidth="1"
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: [0.6, 1.3, 0.6], opacity: [0.45, 0, 0.45] }}
          transition={{ duration: 2.4, delay: 1.3, repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>
    ),
  },
  {
    id: 'branding',
    number: '02',
    title: 'Identidade Visual',
    headline: 'MARCAS COM PRESENÇA',
    summary:
      'Sistemas visuais minimalistas, tipografia forte e direção de arte consistente em cada ponto de contato.',
    tags: ['Branding', 'Tipografia', 'Direção de Arte'],
    visual: (
      <svg
        viewBox="0 0 220 72"
        fill="none"
        className="w-48 sm:w-56 h-16 text-[#1E352F]"
        aria-hidden="true"
      >
        <motion.circle
          cx="92"
          cy="36"
          r="24"
          stroke="currentColor"
          strokeWidth="1.4"
          initial={{ x: -16, opacity: 0 }}
          animate={{ x: [0, 6, 0], opacity: 1 }}
          transition={{
            x: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' },
            opacity: { duration: 0.7 },
          }}
        />
        <motion.circle
          cx="128"
          cy="36"
          r="24"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeOpacity="0.45"
          initial={{ x: 16, opacity: 0 }}
          animate={{ x: [0, -6, 0], opacity: 1 }}
          transition={{
            x: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' },
            opacity: { duration: 0.7 },
          }}
        />
        <motion.rect
          x="105"
          y="31"
          width="10"
          height="10"
          fill="currentColor"
          animate={{ rotate: [0, 90, 180, 270, 360] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: '110px 36px' }}
        />
      </svg>
    ),
  },
  {
    id: 'digital',
    number: '03',
    title: 'Design Digital',
    headline: 'INTERFACES QUE FLUEM',
    summary:
      'Landing pages, portfólios e layouts pensados para guiar o olhar com leveza e clareza.',
    tags: ['UI Design', 'Landing Pages', 'Experiência'],
    visual: (
      <svg
        viewBox="0 0 220 72"
        fill="none"
        className="w-48 sm:w-56 h-16 text-[#1E352F]"
        aria-hidden="true"
      >
        <rect
          x="36"
          y="8"
          width="148"
          height="56"
          rx="8"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeOpacity="0.28"
        />
        <motion.rect
          x="48"
          y="18"
          width="54"
          height="36"
          rx="4"
          fill="currentColor"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 0.9, x: 0 }}
          transition={{ duration: 0.7, ease: FLUID_EASE }}
        />
        <motion.rect
          x="112"
          y="20"
          width="60"
          height="8"
          rx="2"
          fill="currentColor"
          fillOpacity="0.35"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.7, delay: 0.2, ease: FLUID_EASE }}
          style={{ transformOrigin: '112px 24px' }}
        />
        <motion.rect
          x="112"
          y="34"
          width="44"
          height="6"
          rx="2"
          fill="currentColor"
          fillOpacity="0.2"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.7, delay: 0.35, ease: FLUID_EASE }}
          style={{ transformOrigin: '112px 37px' }}
        />
        <motion.rect
          x="112"
          y="46"
          width="28"
          height="6"
          rx="3"
          fill="currentColor"
          fillOpacity="0.7"
          animate={{ opacity: [0.45, 0.9, 0.45] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>
    ),
  },
  {
    id: 'motion',
    number: '04',
    title: 'Motion & Vídeo',
    headline: 'RITMO E MOVIMENTO',
    summary:
      'Edição dinâmica, tipografia cinética e sequências visuais que prendem a atenção do início ao fim.',
    tags: ['Motion', 'Edição', 'Storytelling'],
    visual: (
      <svg
        viewBox="0 0 220 72"
        fill="none"
        className="w-48 sm:w-56 h-16 text-[#1E352F]"
        aria-hidden="true"
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((bar) => (
          <motion.rect
            key={bar}
            x={46 + bar * 16}
            y="18"
            width="6"
            height="36"
            rx="3"
            fill="currentColor"
            animate={{
              scaleY: [0.3, 1, 0.45, 0.85, 0.3],
              opacity: [0.35, 0.95, 0.5, 0.85, 0.35],
            }}
            transition={{
              duration: 1.9,
              delay: bar * 0.11,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            style={{ transformOrigin: `${49 + bar * 16}px 36px` }}
          />
        ))}
      </svg>
    ),
  },
  {
    id: 'social',
    number: '05',
    title: 'Conteúdo & Social',
    headline: 'IMPACTO NAS REDES',
    summary:
      'Criativos, reels e peças visuais desenhadas para parar o scroll e fortalecer o posicionamento.',
    tags: ['Criativos', 'Reels', 'Social Media'],
    visual: (
      <svg
        viewBox="0 0 220 72"
        fill="none"
        className="w-48 sm:w-56 h-16 text-[#1E352F]"
        aria-hidden="true"
      >
        {[-1, 0, 1].map((offset) => (
          <motion.rect
            key={offset}
            x={94 + offset * 44}
            y={offset === 0 ? 10 : 18}
            width="32"
            height={offset === 0 ? 52 : 36}
            rx="6"
            stroke="currentColor"
            strokeWidth="1.4"
            fill={offset === 0 ? 'currentColor' : 'none'}
            fillOpacity={offset === 0 ? 0.08 : 0}
            strokeOpacity={offset === 0 ? 0.9 : 0.3}
            animate={{
              y: offset === 0 ? [10, 6, 10] : [18, 22, 18],
            }}
            transition={{
              duration: 3.2,
              delay: Math.abs(offset) * 0.25,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </svg>
    ),
  },
];

interface ThirdPageProps {
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  externalPaused?: boolean;
  resetKey?: number;
  onUserInteract?: () => void;
}

const AUTO_ADVANCE_MS = 6_000;

function ThirdPage({
  scrollContainerRef,
  externalPaused = false,
  resetKey = 0,
  onUserInteract,
}: ThirdPageProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const isInView = useInView(sectionRef, { amount: 0.45 });
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isHoverPaused, setIsHoverPaused] = useState<boolean>(false);

  const effectivelyPaused = isHoverPaused || externalPaused;

  // Always start at 01 when entering Page 3 or when Movie Mode arrives on it
  useEffect(() => {
    if (isInView || resetKey > 0) {
      setActiveIndex(0);
    }
  }, [isInView, resetKey]);

  // Auto-advance every 6 seconds through 01 -> 02 -> 03 -> 04 -> 05 -> 01
  useEffect(() => {
    if (!isInView || effectivelyPaused) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SPECIALTIES.length);
    }, AUTO_ADVANCE_MS);

    return () => window.clearInterval(timer);
  }, [isInView, effectivelyPaused, activeIndex]);

  const { scrollXProgress } = useScroll({
    container: scrollContainerRef,
    axis: 'x',
  });

  const smoothProgress = useSpring(scrollXProgress, {
    stiffness: 95,
    damping: 24,
    restDelta: 0.0005,
  });

  // Across 6 horizontal pages (0.2 = Page 2, 0.4 = Page 3, 0.6 = Page 4): smoothly reveals & settles on Page 3
  const stageScale = useTransform(smoothProgress, [0.19, 0.38, 0.42, 0.6], [0.84, 1, 1, 0.9]);
  const contentOpacity = useTransform(smoothProgress, [0.19, 0.35, 0.4, 0.6], [0.25, 1, 1, 0.75]);
  const contentX = useTransform(smoothProgress, [0.2, 0.4, 0.6], [40, 0, -24]);

  const activeSpecialty = SPECIALTIES[activeIndex] ?? SPECIALTIES[0];

  return (
    <section
      ref={sectionRef}
      id="skills"
      aria-label="Terceira página — O que eu faço"
      className="relative h-[100dvh] w-screen min-w-[100vw] shrink-0 overflow-hidden flex items-center justify-center px-5 sm:px-8 md:px-12 lg:px-20 pt-4 pb-16 md:pt-0 md:pb-8"
    >
      <motion.div
        style={{ opacity: contentOpacity, x: contentX }}
        className="w-full max-w-6xl grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 md:gap-8 lg:gap-14 items-center will-change-transform"
      >
        {/* Left column: interactive editorial specialty list */}
        <div
          className="md:col-span-5 flex flex-col"
          onMouseEnter={() => setIsHoverPaused(true)}
          onMouseLeave={() => setIsHoverPaused(false)}
        >
          <div className="mb-2.5 sm:mb-4 md:mb-6 lg:mb-8">
            <span className="text-[10px] sm:text-[11px] tracking-[0.26em] uppercase text-[#C8A98E]">
              O que eu faço
            </span>
            <div className="w-6 h-px bg-[#C8A98E]/50 mt-1.5 sm:mt-2" />
          </div>

          <div role="tablist" aria-label="Especialidades" className="flex flex-col">
            {SPECIALTIES.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onClick={() => {
                    setActiveIndex(idx);
                    onUserInteract?.();
                  }}
                  className="relative group flex items-baseline justify-between gap-3 py-1.5 sm:py-2.5 md:py-3 lg:py-4 border-t border-[#C8A98E]/20 last:border-b text-left transition-colors"
                >
                  <div className="flex items-baseline gap-2.5 sm:gap-3 lg:gap-4">
                    <span
                      className={`text-[10px] sm:text-[11px] tracking-[0.2em] tabular-nums transition-colors duration-300 ${
                        isActive ? 'text-[#C8A98E]' : 'text-[#C8A98E]/35 group-hover:text-[#C8A98E]/70'
                      }`}
                    >
                      {item.number}
                    </span>
                    <span
                      className={`font-display text-xl sm:text-3xl md:text-[1.95rem] lg:text-[2.6rem] leading-none tracking-tight transition-all duration-300 ${
                        isActive
                          ? 'text-[#FAF8F5] translate-x-1.5'
                          : 'text-[#FAF8F5]/35 group-hover:text-[#FAF8F5]/80'
                      }`}
                    >
                      {item.title}
                    </span>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`text-sm transition-all duration-300 ${
                      isActive
                        ? 'text-[#C8A98E] opacity-100 translate-x-0'
                        : 'text-[#C8A98E]/35 opacity-0 -translate-x-2 group-hover:opacity-70 group-hover:translate-x-0'
                    }`}
                  >
                    →
                  </span>

                  {/* Subtle 6s progress hairline along active row while auto-cycling */}
                  {isActive && isInView && !effectivelyPaused && (
                    <motion.span
                      key={`progress-${item.id}-${activeIndex}-${resetKey}`}
                      aria-hidden="true"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: AUTO_ADVANCE_MS / 1000, ease: 'linear' }}
                      className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-[#C8A98E] origin-left"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <p className="mt-4 lg:mt-5 text-[10px] lg:text-[11px] tracking-[0.18em] uppercase text-[#C8A98E]/50 hidden md:block">
            Passe o mouse ou clique para alternar o palco
          </p>
        </div>

        {/* Right column: minimalist warm ivory interactive video/motion stage matching Page 2 */}
        <motion.div
          style={{ scale: stageScale }}
          className="md:col-span-7 flex justify-center md:justify-end origin-center will-change-transform"
        >
          <div
            role="tabpanel"
            aria-label={activeSpecialty.title}
            className="relative w-full max-w-[680px] min-h-[248px] sm:min-h-0 sm:aspect-[16/10] max-h-[52dvh] sm:max-h-[62vh] md:max-h-[66vh] rounded-2xl overflow-hidden bg-[#FAF8F5] text-[#1E352F] ring-1 ring-[#C8A98E]/30 select-none flex items-center"
          >
            {/* Subtle top-left editorial tag */}
            <div className="absolute top-3.5 left-4 sm:top-5 sm:left-6 lg:top-6 lg:left-7 z-20 flex items-center gap-2 sm:gap-2.5 text-[9px] sm:text-[10px] tracking-[0.22em] uppercase text-[#9A7A5E] font-medium">
              <span className="tabular-nums">{activeSpecialty.number}</span>
              <span className="w-3 h-px bg-[#C8A98E]" />
              <span className="truncate max-w-[200px] sm:max-w-none">{activeSpecialty.title}</span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeSpecialty.id}
                initial={{ opacity: 0, y: 12, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -10, filter: 'blur(8px)' }}
                transition={{ duration: 0.45, ease: FLUID_EASE }}
                className="relative z-10 w-full h-full flex flex-col items-center justify-center text-center px-5 pt-10 pb-5 sm:py-0 sm:px-10 lg:px-14"
              >
                {activeSpecialty.videoSrc ? (
                  <video
                    src={activeSpecialty.videoSrc}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <>
                    <div className="mb-2 sm:mb-3 lg:mb-5 scale-[0.78] sm:scale-100 origin-center">
                      {activeSpecialty.visual}
                    </div>

                    <h2 className="font-display text-[clamp(1.65rem,4vw,3.9rem)] leading-[0.96] tracking-tight text-[#1E352F]">
                      {activeSpecialty.headline}
                    </h2>

                    <p className="mt-2 sm:mt-3 lg:mt-4 text-[11px] sm:text-sm text-[#1E352F]/70 max-w-md font-light leading-relaxed">
                      {activeSpecialty.summary}
                    </p>

                    <div className="mt-3 sm:mt-4 lg:mt-6 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                      {activeSpecialty.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[10px] tracking-[0.16em] uppercase text-[#1E352F]/85 bg-[#C8A98E]/20 border border-[#C8A98E]/35"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}

export default memo(ThirdPage);
