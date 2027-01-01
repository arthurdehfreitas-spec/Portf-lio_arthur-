import { memo, useEffect, useRef, useState } from 'react';
import type { MouseEvent, RefObject } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';

export interface ToolTile {
  id: string;
  number: string;
  name: string;
  logoSrc: string;
  imgClassName?: string;
  left: string;
  top: string;
  mobileLeft: string;
  mobileTop: string;
  size: 'sm' | 'md' | 'lg';
  depth: number;
  driftX: number;
  driftY: number;
  rotate: number;
  duration: number;
  delay: number;
}

const FLUID_EASE = [0.22, 1, 0.36, 1] as const;

export const TOOL_TILES: ToolTile[] = [
  {
    id: 'github',
    number: '01',
    name: 'GitHub',
    logoSrc: '/logos/github.svg',
    imgClassName: 'p-3 sm:p-[18px]',
    left: '12%',
    top: '33%',
    mobileLeft: '28%',
    mobileTop: '28%',
    size: 'md',
    depth: 1.1,
    driftX: 10,
    driftY: 11,
    rotate: 2.5,
    duration: 7.2,
    delay: 0.0,
  },
  {
    id: 'google-flow',
    number: '02',
    name: 'Google Flow',
    logoSrc: '/logos/google-flow.webp',
    imgClassName: 'p-2.5 sm:p-3.5 mix-blend-lighten',
    left: '28%',
    top: '17%',
    mobileLeft: '18%',
    mobileTop: '14%',
    size: 'lg',
    depth: 0.85,
    driftX: -9,
    driftY: 9,
    rotate: -2,
    duration: 6.8,
    delay: 0.5,
  },
  {
    id: 'chatgpt',
    number: '03',
    name: 'ChatGPT',
    logoSrc: '/logos/chatgpt.svg',
    imgClassName: 'p-3 sm:p-[18px]',
    left: '53%',
    top: '16%',
    mobileLeft: '50%',
    mobileTop: '12%',
    size: 'md',
    depth: 1.15,
    driftX: 10,
    driftY: -9,
    rotate: 2.2,
    duration: 7.9,
    delay: 0.25,
  },
  {
    id: 'claude',
    number: '04',
    name: 'Claude',
    logoSrc: '/logos/claude.svg',
    imgClassName: 'p-3 sm:p-[18px]',
    left: '75%',
    top: '18%',
    mobileLeft: '82%',
    mobileTop: '14%',
    size: 'lg',
    depth: 1.0,
    driftX: -10,
    driftY: 10,
    rotate: 2.4,
    duration: 7.4,
    delay: 0.65,
  },
  {
    id: 'antigravity',
    number: '05',
    name: 'Antigravity',
    logoSrc: '/logos/antigravity.svg',
    imgClassName: 'p-3 sm:p-[18px]',
    left: '86%',
    top: '36%',
    mobileLeft: '72%',
    mobileTop: '28%',
    size: 'lg',
    depth: 0.95,
    driftX: -10,
    driftY: 11,
    rotate: -2.4,
    duration: 7.5,
    delay: 0.9,
  },
  {
    id: 'google-ads',
    number: '06',
    name: 'Google Ads',
    logoSrc: '/logos/google-ads.svg',
    imgClassName: 'p-3 sm:p-[18px]',
    left: '14%',
    top: '59%',
    mobileLeft: '18%',
    mobileTop: '68%',
    size: 'lg',
    depth: 1.25,
    driftX: 9,
    driftY: -11,
    rotate: -1.8,
    duration: 8.4,
    delay: 0.4,
  },
  {
    id: 'meta-ads',
    number: '07',
    name: 'Meta Ads',
    logoSrc: '/logos/meta-ads.svg',
    imgClassName: 'p-3 sm:p-[18px]',
    left: '84%',
    top: '59%',
    mobileLeft: '82%',
    mobileTop: '68%',
    size: 'md',
    depth: 1.15,
    driftX: -10,
    driftY: -10,
    rotate: 2.3,
    duration: 7.7,
    delay: 0.2,
  },
  {
    id: 'canva',
    number: '08',
    name: 'Canva',
    logoSrc: '/logos/canva.svg',
    imgClassName: 'p-2.5 sm:p-3.5',
    left: '22%',
    top: '76%',
    mobileLeft: '50%',
    mobileTop: '66%',
    size: 'md',
    depth: 1.0,
    driftX: 10,
    driftY: -9,
    rotate: 2.4,
    duration: 7.3,
    delay: 0.8,
  },
  {
    id: 'affinity',
    number: '09',
    name: 'Affinity',
    logoSrc: '/logos/affinity.svg',
    imgClassName: 'p-2.5 sm:p-4',
    left: '41%',
    top: '77%',
    mobileLeft: '21%',
    mobileTop: '81%',
    size: 'md',
    depth: 0.8,
    driftX: -8,
    driftY: 9,
    rotate: -2.2,
    duration: 6.9,
    delay: 0.45,
  },
  {
    id: 'html5',
    number: '10',
    name: 'HTML5',
    logoSrc: '/logos/html5.svg',
    imgClassName: 'p-2.5 sm:p-4',
    left: '60%',
    top: '77%',
    mobileLeft: '50%',
    mobileTop: '82%',
    size: 'md',
    depth: 0.95,
    driftX: 9,
    driftY: -9,
    rotate: 2.1,
    duration: 7.6,
    delay: 0.35,
  },
  {
    id: 'power-bi',
    number: '11',
    name: 'Power BI',
    logoSrc: '/logos/power-bi.svg',
    imgClassName: 'p-3 sm:p-[18px]',
    left: '77%',
    top: '74%',
    mobileLeft: '79%',
    mobileTop: '81%',
    size: 'md',
    depth: 1.15,
    driftX: 10,
    driftY: 10,
    rotate: -2.3,
    duration: 8.1,
    delay: 1.0,
  },
];

// Clockwise visual orbit order for Cinema Mode's invisible spotlight sweep around FERRAMENTAS
const CINEMA_ORBIT_ORDER = [
  'github',
  'google-flow',
  'chatgpt',
  'claude',
  'antigravity',
  'meta-ads',
  'power-bi',
  'html5',
  'affinity',
  'canva',
  'google-ads',
] as const;

const CINEMA_INITIAL_BREATH_MS = 800;
const CINEMA_STEP_MS = 1_350;

const SIZE_CLASSES: Record<ToolTile['size'], string> = {
  sm: 'w-[54px] h-[54px] sm:w-[70px] sm:h-[70px] md:w-[78px] md:h-[78px] rounded-[16px] sm:rounded-2xl',
  md: 'w-[58px] h-[58px] sm:w-20 sm:h-20 md:w-[90px] md:h-[90px] rounded-[18px] sm:rounded-[20px]',
  lg: 'w-[62px] h-[62px] sm:w-[88px] sm:h-[88px] md:w-[100px] md:h-[100px] rounded-[19px] sm:rounded-[22px]',
};

interface FloatingTileProps {
  tile: ToolTile;
  mouseX: ReturnType<typeof useSpring>;
  mouseY: ReturnType<typeof useSpring>;
  isHovered: boolean;
  hasAnyHover: boolean;
  isSectionInView: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
  onHoverStart: () => void;
  onHoverEnd: () => void;
  onSelect: () => void;
}

const FloatingTile = memo(function FloatingTile({
  tile,
  mouseX,
  mouseY,
  isHovered,
  hasAnyHover,
  isSectionInView,
  isMobile,
  reducedMotion,
  onHoverStart,
  onHoverEnd,
  onSelect,
}: FloatingTileProps) {
  const parallaxX = useTransform(mouseX, (v) => (isMobile ? 0 : v * 16 * tile.depth));
  const parallaxY = useTransform(mouseY, (v) => (isMobile ? 0 : v * 12 * tile.depth));
  const driftScale = isMobile ? 0.42 : 1;

  return (
    <div
      style={{
        left: isMobile ? tile.mobileLeft : tile.left,
        top: isMobile ? tile.mobileTop : tile.top,
      }}
      className={`absolute z-20 ${isMobile ? '-translate-x-1/2 -translate-y-1/2' : ''}`}
    >
      <motion.div
        style={{
          x: parallaxX,
          y: parallaxY,
        }}
        className="will-change-transform"
      >
        <motion.div
          animate={
            reducedMotion || !isSectionInView
              ? { x: 0, y: 0, rotate: 0 }
              : {
                  x: [0, tile.driftX * driftScale, -tile.driftX * 0.45 * driftScale, 0],
                  y: [0, tile.driftY * driftScale, -tile.driftY * 0.65 * driftScale, 0],
                  rotate: [-tile.rotate, tile.rotate, -tile.rotate * 0.5, -tile.rotate],
                }
          }
          transition={
            reducedMotion || !isSectionInView
              ? { duration: 0.3 }
              : {
                  duration: tile.duration,
                  delay: tile.delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
          className="relative"
        >
          <motion.button
            type="button"
            aria-label={tile.name}
            onMouseEnter={onHoverStart}
            onMouseLeave={onHoverEnd}
            onFocus={onHoverStart}
            onBlur={onHoverEnd}
            onClick={onSelect}
            animate={{ scale: isHovered ? 1.1 : 1 }}
            whileTap={{ scale: 0.97 }}
            transition={{ duration: 0.38, ease: FLUID_EASE }}
            className={`relative flex flex-col items-center justify-center select-none transition-colors duration-300 focus:outline-none ${SIZE_CLASSES[tile.size]} ${
              isHovered
                ? 'bg-[#2A4840] border border-[#C8A98E]'
                : 'bg-[#182C27] border border-[#C8A98E]/25 hover:border-[#C8A98E]/75'
            } ${hasAnyHover && !isHovered ? 'opacity-55' : 'opacity-100'}`}
          >
            <img
              src={tile.logoSrc}
              alt={tile.name}
              width={64}
              height={64}
              loading="lazy"
              decoding="async"
              draggable={false}
              className={`w-full h-full object-contain pointer-events-none select-none transition-transform duration-300 ${
                tile.imgClassName ?? 'p-3.5 sm:p-4'
              }`}
            />
          </motion.button>
        </motion.div>
      </motion.div>
    </div>
  );
});

interface FifthPageProps {
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  isCinemaPlaying?: boolean;
  resetKey?: number;
  onUserInteract?: () => void;
}

function FifthPage({
  scrollContainerRef,
  isCinemaPlaying = false,
  resetKey = 0,
  onUserInteract,
}: FifthPageProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const isSectionNear = useInView(sectionRef, { amount: 0.05 });
  const isInView = useInView(sectionRef, { amount: 0.45 });
  const reducedMotion = Boolean(useReducedMotion());
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [cinemaHighlightId, setCinemaHighlightId] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Invisible-mouse clockwise spotlight exclusively during Cinema Mode ("Assistir história")
  useEffect(() => {
    if (!isCinemaPlaying || !isInView) {
      setCinemaHighlightId(null);
      return;
    }

    const timers: number[] = [];
    setCinemaHighlightId(null);

    CINEMA_ORBIT_ORDER.forEach((toolId, idx) => {
      timers.push(
        window.setTimeout(() => {
          setCinemaHighlightId(toolId);
        }, CINEMA_INITIAL_BREATH_MS + idx * CINEMA_STEP_MS),
      );
    });

    // Return softly to calm rest right before CENA 05 begins
    timers.push(
      window.setTimeout(() => {
        setCinemaHighlightId(null);
      }, CINEMA_INITIAL_BREATH_MS + CINEMA_ORBIT_ORDER.length * CINEMA_STEP_MS),
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isCinemaPlaying, isInView, resetKey]);

  const rawMouseX = useMotionValue(0);
  const rawMouseY = useMotionValue(0);
  const mouseX = useSpring(rawMouseX, { stiffness: 70, damping: 20 });
  const mouseY = useSpring(rawMouseY, { stiffness: 70, damping: 20 });

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    rawMouseX.set(nx);
    rawMouseY.set(ny);
  };

  const handleMouseLeave = () => {
    rawMouseX.set(0);
    rawMouseY.set(0);
    setHoveredId(null);
  };

  const { scrollXProgress } = useScroll({
    container: scrollContainerRef,
    axis: 'x',
  });

  const smoothProgress = useSpring(scrollXProgress, {
    stiffness: 95,
    damping: 24,
    restDelta: 0.0005,
  });

  // Across 6 horizontal pages (0.6 = Page 4, 0.8 = Page 5, 1.0 = Page 6)
  const contentOpacity = useTransform(smoothProgress, [0.6, 0.76, 0.8, 1.0], [0.15, 1, 1, 0.7]);
  const contentScale = useTransform(smoothProgress, [0.6, 0.78, 0.82, 1.0], [0.92, 1, 1, 0.94]);

  const activeId = hoveredId ?? cinemaHighlightId;
  const activeTile = TOOL_TILES.find((t) => t.id === activeId) ?? null;

  return (
    <section
      ref={sectionRef}
      id="tools"
      aria-label="Quinta página — Ferramentas"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative h-[100dvh] w-screen min-w-[100vw] shrink-0 overflow-hidden bg-[#1E352F] flex items-center justify-center"
    >
      <motion.div
        style={{ opacity: contentOpacity, scale: contentScale }}
        className="relative w-full h-full flex items-center justify-center will-change-transform"
      >
        {/* Centerpiece minimalist heading */}
        <div className="relative z-10 flex flex-col items-center text-center px-6 pointer-events-none select-none">
          <span className="text-[10px] sm:text-[11px] tracking-[0.28em] uppercase text-[#C8A98E] mb-2.5">
            Conhecimento
          </span>

          <h2 className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl tracking-tight text-[#FAF8F5] leading-none">
            FERRAMENTAS
          </h2>

          <div className="w-8 h-px bg-[#C8A98E]/55 my-3.5" />

          <div className="h-5 flex items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.span
                key={activeTile ? activeTile.id : 'default'}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25, ease: FLUID_EASE }}
                className={`text-[10px] sm:text-[11px] tracking-[0.22em] uppercase transition-colors duration-200 ${
                  activeTile ? 'text-[#FAF8F5]' : 'text-[#C8A98E]/75'
                }`}
              >
                {activeTile ? activeTile.name : 'Softwares e plataformas'}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>

        {/* Floating rounded-square logo tiles distributed organically around the page */}
        {TOOL_TILES.map((tile) => (
          <FloatingTile
            key={tile.id}
            tile={tile}
            mouseX={mouseX}
            mouseY={mouseY}
            isHovered={activeId === tile.id}
            hasAnyHover={activeId !== null}
            isSectionInView={isSectionNear}
            isMobile={isMobile}
            reducedMotion={reducedMotion}
            onHoverStart={() => {
              if (!isMobile) setHoveredId(tile.id);
            }}
            onHoverEnd={() => {
              if (!isMobile) setHoveredId((prev) => (prev === tile.id ? null : prev));
            }}
            onSelect={() => {
              if (isMobile) {
                setHoveredId((prev) => (prev === tile.id ? null : tile.id));
              }
              onUserInteract?.();
            }}
          />
        ))}
      </motion.div>
    </section>
  );
}

export default memo(FifthPage);
