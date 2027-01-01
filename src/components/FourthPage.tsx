import { memo, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import type { MotionValue } from 'framer-motion';

type DepthLayer = 'back' | 'mid' | 'front';

export interface ProjectSlot {
  id: string;
  number: string;
  title: string;
  category: string;
  year: string;
  aspectClass: string;
  widthClass: string;
  mobileWidthClass: string;
  depth: DepthLayer;
  /** Starting horizontal position in vw at progress = 0 (all off-screen right so intro is pure typography) */
  leftBaseVw: number;
  mobileLeftBaseVw: number;
  /** Vertical anchor in % of viewport height */
  topPct: string;
  mobileTopPct: string;
  /** Optional editorial caption shown beneath hero frames */
  footnote?: string;
  imageSrc?: string;
  imageWebpSrc?: string;
  imageWidth?: number;
  imageHeight?: number;
  /** Optional looping motion video displayed directly inside the card & lightbox */
  videoSrc?: string;
  videoPosterSrc?: string;
}

const FLUID_EASE = [0.22, 1, 0.36, 1] as const;

// Wide, airy 3-tier parallax spacing mathematically verified for >= 44px clearance everywhere across p ∈ [0, 1]
const DEPTH_CONFIG: Record<
  DepthLayer,
  {
    travelVw: number;
    mobileTravelVw: number;
    entryY: number;
    pointerFactor: number;
    zClass: string;
    restOpacity: number;
  }
> = {
  back: {
    travelVw: 248,
    mobileTravelVw: 592,
    entryY: 22,
    pointerFactor: 4,
    zClass: 'z-10',
    restOpacity: 0.6,
  },
  mid: {
    travelVw: 266,
    mobileTravelVw: 596,
    entryY: 32,
    pointerFactor: 8,
    zClass: 'z-20',
    restOpacity: 0.9,
  },
  front: {
    travelVw: 284,
    mobileTravelVw: 600,
    entryY: 42,
    pointerFactor: 12,
    zClass: 'z-30',
    restOpacity: 1,
  },
};

export const PROJECT_SLOTS: ProjectSlot[] = [
  {
    id: 'projeto-01',
    number: '01',
    title: 'Rotary Club Tupã · Kaingangs',
    category: 'Animação 3D · Vídeo',
    year: '2026',
    aspectClass: 'aspect-video',
    widthClass: 'w-[228px] sm:w-[258px] md:w-[288px] lg:w-[324px]',
    mobileWidthClass: 'w-[74vw] max-w-[290px]',
    depth: 'mid',
    leftBaseVw: 108,
    mobileLeftBaseVw: 106,
    topPct: '42%',
    mobileTopPct: '24%',
    imageSrc: '/projects/rotary-club-tupa-capa.jpg',
    imageWebpSrc: '/projects/rotary-club-tupa-capa.webp',
    imageWidth: 1280,
    imageHeight: 720,
    footnote:
      'Animação 3D produzida com Google Flow para o Rotary Club Tupã e exibida em todos os postos de saúde da cidade.',
  },
  {
    id: 'projeto-02',
    number: '02',
    title: 'Projeto 02',
    category: 'Social Media',
    year: '2026',
    aspectClass: 'aspect-square',
    widthClass: 'w-[96px] sm:w-[104px] md:w-[112px] lg:w-[124px]',
    mobileWidthClass: 'w-[52vw] max-w-[205px]',
    depth: 'back',
    leftBaseVw: 136,
    mobileLeftBaseVw: 194,
    topPct: '9%',
    mobileTopPct: '28%',
  },
  {
    id: 'projeto-03',
    number: '03',
    title: 'Ferramentas de Tecnologia',
    category: 'Motion · Social Media',
    year: '2026',
    aspectClass: 'aspect-[4/5]',
    widthClass: 'w-[194px] sm:w-[214px] md:w-[234px] lg:w-[260px]',
    mobileWidthClass: 'w-[66vw] max-w-[258px]',
    depth: 'front',
    leftBaseVw: 180,
    mobileLeftBaseVw: 260,
    topPct: '13%',
    mobileTopPct: '12%',
    videoSrc: '/projects/ferramentas-tecnologia-motion.mp4',
    videoPosterSrc: '/projects/ferramentas-tecnologia-poster.webp',
    footnote:
      'Criativo animado para redes sociais produzido com Google Flow e Canva, com carrossel contínuo de ferramentas em loop.',
  },
  {
    id: 'projeto-04',
    number: '04',
    title: 'Projeto 04',
    category: 'Identidade Visual',
    year: '2026',
    aspectClass: 'aspect-square',
    widthClass: 'w-[96px] sm:w-[104px] md:w-[112px] lg:w-[122px]',
    mobileWidthClass: 'w-[52vw] max-w-[205px]',
    depth: 'back',
    leftBaseVw: 214,
    mobileLeftBaseVw: 340,
    topPct: '8%',
    mobileTopPct: '28%',
  },
  {
    id: 'projeto-05',
    number: '05',
    title: 'Projeto 05',
    category: 'Motion & Vídeo',
    year: '2026',
    aspectClass: 'aspect-square',
    widthClass: 'w-[128px] sm:w-[140px] md:w-[150px] lg:w-[168px]',
    mobileWidthClass: 'w-[58vw] max-w-[225px]',
    depth: 'mid',
    leftBaseVw: 248,
    mobileLeftBaseVw: 406,
    topPct: '48%',
    mobileTopPct: '24%',
  },
  {
    id: 'projeto-06',
    number: '06',
    title: 'Projeto 06',
    category: 'Tráfego Pago',
    year: '2026',
    aspectClass: 'aspect-[4/5]',
    widthClass: 'w-[96px] sm:w-[104px] md:w-[112px] lg:w-[124px]',
    mobileWidthClass: 'w-[54vw] max-w-[215px]',
    depth: 'back',
    leftBaseVw: 270,
    mobileLeftBaseVw: 478,
    topPct: '54%',
    mobileTopPct: '20%',
  },
  {
    id: 'projeto-07',
    number: '07',
    title: 'Projeto 07',
    category: 'Design Digital',
    year: '2026',
    aspectClass: 'aspect-[4/5]',
    widthClass: 'w-[104px] sm:w-[114px] md:w-[124px] lg:w-[138px]',
    mobileWidthClass: 'w-[54vw] max-w-[215px]',
    depth: 'mid',
    leftBaseVw: 308,
    mobileLeftBaseVw: 546,
    topPct: '8%',
    mobileTopPct: '20%',
  },
  {
    id: 'projeto-08',
    number: '08',
    title: 'Projeto 08',
    category: 'Projeto em Destaque',
    year: '2026',
    aspectClass: 'aspect-[10/11]',
    widthClass: 'w-[196px] sm:w-[220px] md:w-[240px] lg:w-[272px]',
    mobileWidthClass: 'w-[68vw] max-w-[266px]',
    depth: 'front',
    leftBaseVw: 350,
    mobileLeftBaseVw: 614,
    topPct: '11%',
    mobileTopPct: '15%',
    footnote:
      'Cada entrega combina estratégia, estética minimalista e execução precisa para gerar presença real.',
  },
];

interface ParallaxCardProps {
  project: ProjectSlot;
  progressMV: MotionValue<number>;
  mouseX: MotionValue<number>;
  mouseY: MotionValue<number>;
  isHovered: boolean;
  hasAnyHover: boolean;
  isSectionNear: boolean;
  isMobile: boolean;
  onHoverStart: () => void;
  onHoverEnd: () => void;
  onSelect: () => void;
}

const ParallaxProjectCard = memo(function ParallaxProjectCard({
  project,
  progressMV,
  mouseX,
  mouseY,
  isHovered,
  hasAnyHover,
  isSectionNear,
  isMobile,
  onHoverStart,
  onHoverEnd,
  onSelect,
}: ParallaxCardProps) {
  const cfg = DEPTH_CONFIG[project.depth];
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [hasLoadedVideo, setHasLoadedVideo] = useState(false);

  // Lazy-load and auto-play looping project videos ONLY when Page 4 is actually near/in view
  useEffect(() => {
    if (!project.videoSrc) return;
    if (isSectionNear && !hasLoadedVideo) {
      setHasLoadedVideo(true);
    }
    const videoEl = videoRef.current;
    if (!videoEl) return;
    if (isSectionNear) {
      void videoEl.play().catch(() => {});
    } else {
      videoEl.pause();
    }
  }, [hasLoadedVideo, isSectionNear, project.videoSrc]);

  // Horizontal parallax travel at layer-specific speed (mobile uses guaranteed non-overlapping panorama spacing)
  const baseVw = isMobile ? project.mobileLeftBaseVw : project.leftBaseVw;
  const travelVw = isMobile ? cfg.mobileTravelVw : cfg.travelVw;
  const left = useTransform(progressMV, (p) => `${baseVw - p * travelVw}vw`);

  // Gentle vertical settle as cards glide in
  const entryY = useTransform(progressMV, [0, 0.2], [isMobile ? cfg.entryY * 0.55 : cfg.entryY, 0]);

  // Subtle depth-scaled pointer parallax (disabled on touch/mobile so cards never drift into neighbors)
  const pointerX = useTransform(mouseX, (v) => (isMobile ? 0 : v * cfg.pointerFactor));
  const pointerY = useTransform(mouseY, (v) => (isMobile ? 0 : v * (cfg.pointerFactor * 0.7)));

  const y = useTransform([entryY, pointerY], ([ey, py]: number[]) => ey + py);

  const hasMedia = Boolean(project.imageSrc || project.videoSrc);
  const baseRestOpacity = hasMedia ? 1 : isMobile ? Math.max(0.78, cfg.restOpacity) : cfg.restOpacity;
  const computedOpacity = hasAnyHover
    ? isHovered
      ? 1
      : Math.max(0.28, baseRestOpacity * 0.52)
    : baseRestOpacity;

  return (
    <motion.div
      data-depth={project.depth}
      style={{
        left,
        top: isMobile ? project.mobileTopPct : project.topPct,
        x: pointerX,
        y,
      }}
      className={`absolute ${cfg.zClass} ${isMobile ? project.mobileWidthClass : project.widthClass} will-change-transform`}
    >
      <motion.button
        type="button"
        onMouseEnter={onHoverStart}
        onMouseLeave={onHoverEnd}
        onFocus={onHoverStart}
        onBlur={onHoverEnd}
        onClick={onSelect}
        animate={{
          opacity: computedOpacity,
          scale: isHovered ? 1.03 : 1,
        }}
        transition={{ duration: 0.34, ease: FLUID_EASE }}
        className="group relative w-full flex flex-col text-left focus:outline-none"
      >
        {/* Top micro-metadata label */}
        <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5 text-[8px] sm:text-[9px] tracking-[0.22em] uppercase text-[#C8A98E]/80 group-hover:text-[#FAF8F5] transition-colors duration-300">
          <span className="truncate">{project.title}</span>
          <span className="tabular-nums shrink-0 opacity-75">{project.year}</span>
        </div>

        {/* Minimalist frame ready for Arthur's project images */}
        <div
          className={`relative w-full ${project.aspectClass} rounded-lg overflow-hidden transition-colors duration-400 ${
            isHovered
              ? 'bg-[#2B4941] border border-[#C8A98E]'
              : project.depth === 'front'
                ? 'bg-[#243E37] border border-[#C8A98E]/35'
                : 'bg-[#192D28] border border-[#C8A98E]/20'
          }`}
        >
          {project.videoSrc ? (
            <video
              ref={videoRef}
              src={hasLoadedVideo ? project.videoSrc : undefined}
              poster={project.videoPosterSrc}
              loop
              muted
              playsInline
              preload="none"
              width={864}
              height={1080}
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] pointer-events-none select-none"
            />
          ) : project.imageSrc ? (
            <picture className="block w-full h-full">
              {project.imageWebpSrc && (
                <source srcSet={project.imageWebpSrc} type="image/webp" />
              )}
              <img
                src={project.imageSrc}
                alt={project.title}
                width={project.imageWidth ?? 1280}
                height={project.imageHeight ?? 720}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] pointer-events-none select-none"
              />
            </picture>
          ) : (
            <div className="relative w-full h-full flex flex-col items-center justify-center p-3 text-center select-none">
              <span
                aria-hidden="true"
                className="absolute top-2.5 left-2.5 w-2 h-2 border-t border-l border-[#C8A98E]/40"
              />
              <span
                aria-hidden="true"
                className="absolute top-2.5 right-2.5 w-2 h-2 border-t border-r border-[#C8A98E]/40"
              />
              <span
                aria-hidden="true"
                className="absolute bottom-2.5 left-2.5 w-2 h-2 border-b border-l border-[#C8A98E]/40"
              />
              <span
                aria-hidden="true"
                className="absolute bottom-2.5 right-2.5 w-2 h-2 border-b border-r border-[#C8A98E]/40"
              />

              <span
                className={`font-display leading-none tracking-tight transition-colors duration-300 ${
                  project.depth === 'front'
                    ? 'text-4xl sm:text-5xl md:text-6xl'
                    : project.depth === 'mid'
                      ? 'text-3xl sm:text-4xl'
                      : 'text-2xl sm:text-3xl'
                } ${isHovered ? 'text-[#FAF8F5]' : 'text-[#C8A98E]/45'}`}
              >
                {project.number}
              </span>

              <span className="mt-2 text-[8px] sm:text-[9px] tracking-[0.22em] uppercase text-[#C8A98E]/70 group-hover:text-[#FAF8F5] transition-colors">
                {project.category}
              </span>

              {project.depth === 'front' && (
                <span className="mt-1.5 text-[8px] tracking-[0.2em] uppercase text-[#FAF8F5]/35">
                  Espaço para imagem
                </span>
              )}
            </div>
          )}
        </div>

        {project.footnote && (
          <p className="mt-2.5 text-[10px] sm:text-[11px] font-light leading-relaxed text-[#FAF8F5]/75 max-w-[92%]">
            {project.footnote}
          </p>
        )}
      </motion.button>
    </motion.div>
  );
});

interface FourthPageProps {
  progressMV: MotionValue<number>;
  externalPaused?: boolean;
  resetKey?: number;
  onScrubProgress?: (nextProgress: number) => void;
  onUserInteract?: () => void;
}

const CINEMA_INTRO_HOLD_MS = 1_800;
const CINEMA_CRUISE_MS = 15_500;

function FourthPage({
  progressMV,
  externalPaused = false,
  resetKey = 0,
  onScrubProgress,
  onUserInteract,
}: FourthPageProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const isSectionNear = useInView(sectionRef, { amount: 0.05 });
  const isInView = useInView(sectionRef, { amount: 0.45 });
  const reducedMotion = Boolean(useReducedMotion());

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [expandedProject, setExpandedProject] = useState<ProjectSlot | null>(null);
  const [isDraggingStage, setIsDraggingStage] = useState(false);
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

  const cinemaActiveRef = useRef(false);
  const cinemaCruiseElapsedRef = useRef(0);

  // Drag state refs
  const dragActiveRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartProgressRef = useRef(0);
  const dragMovedRef = useRef(false);

  // Subtle interactive pointer parallax
  const rawMouseX = useMotionValue(0);
  const rawMouseY = useMotionValue(0);
  const mouseX = useSpring(rawMouseX, { stiffness: 75, damping: 22 });
  const mouseY = useSpring(rawMouseY, { stiffness: 75, damping: 22 });

  // Activate Cinema Mode auto-cruise whenever Cinema Mode resets Page 4 on arrival
  useEffect(() => {
    if (resetKey > 0) {
      cinemaActiveRef.current = true;
      cinemaCruiseElapsedRef.current = 0;
      onScrubProgress?.(0);
    }
  }, [onScrubProgress, resetKey]);

  // Stop Cinema cruise if paused or left viewport
  useEffect(() => {
    if (externalPaused || !isInView) {
      cinemaActiveRef.current = false;
    }
  }, [externalPaused, isInView]);

  // Cinema Mode automatic dolly cruise across the 8-card parallax panorama
  useEffect(() => {
    if (!isInView || externalPaused || expandedProject || reducedMotion || resetKey === 0) return;
    if (!cinemaActiveRef.current) return;

    let rafId = 0;
    let lastNow: number | null = null;

    const tick = (now: number) => {
      if (!cinemaActiveRef.current) return;
      if (lastNow === null) lastNow = now;
      const dtMs = Math.min(50, now - lastNow);
      lastNow = now;

      cinemaCruiseElapsedRef.current = Math.min(
        CINEMA_INTRO_HOLD_MS + CINEMA_CRUISE_MS,
        cinemaCruiseElapsedRef.current + dtMs,
      );
      const cruiseElapsed = Math.max(0, cinemaCruiseElapsedRef.current - CINEMA_INTRO_HOLD_MS);
      const linearT = Math.min(1, cruiseElapsed / CINEMA_CRUISE_MS);
      const easedT = -(Math.cos(Math.PI * linearT) - 1) / 2;

      onScrubProgress?.(easedT);

      if (linearT < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [expandedProject, externalPaused, isInView, onScrubProgress, reducedMotion, resetKey]);

  // Close lightbox on Escape
  useEffect(() => {
    if (!expandedProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedProject(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedProject]);

  const handleStagePointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    // Touch swipes are handled seamlessly by Index's unified touch-drag engine across all 7 pages
    if (e.pointerType === 'touch') return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    cinemaActiveRef.current = false;
    dragActiveRef.current = true;
    dragMovedRef.current = false;
    dragStartXRef.current = e.clientX;
    dragStartProgressRef.current = progressMV.get();
    setIsDraggingStage(true);
    onUserInteract?.();
  };

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    if (!reducedMotion && !isMobile) {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      rawMouseX.set(nx);
      rawMouseY.set(ny);
    }

    if (!dragActiveRef.current) return;
    const dx = e.clientX - dragStartXRef.current;
    if (Math.abs(dx) > 4) dragMovedRef.current = true;
    const deltaP = -dx / Math.max(540, window.innerWidth * 1.1);
    onScrubProgress?.(dragStartProgressRef.current + deltaP);
  };

  const handleStagePointerUp = () => {
    if (!dragActiveRef.current) return;
    dragActiveRef.current = false;
    setIsDraggingStage(false);
  };

  // Intro headline + subtitle glide smoothly left & up out of the way (p: 0 -> 0.14)
  const headlineX = useTransform(progressMV, [0, 0.14], ['0vw', '-28vw']);
  const headlineY = useTransform(progressMV, [0, 0.14], [0, -90]);
  const headlineOpacity = useTransform(progressMV, [0, 0.09, 0.14], [1, 0.4, 0]);
  const headlineScale = useTransform(progressMV, [0, 0.14], [1, 0.95]);

  return (
    <section
      ref={sectionRef}
      id="projects"
      aria-label="Quarta página — Projetos em panorama"
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onPointerCancel={handleStagePointerUp}
      onPointerLeave={() => {
        rawMouseX.set(0);
        rawMouseY.set(0);
        handleStagePointerUp();
      }}
      className={`relative h-[100dvh] w-screen min-w-[100vw] shrink-0 overflow-hidden bg-[#1E352F] select-none ${
        isDraggingStage ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Phase A: Pure centered editorial intro (zero cards on screen at p = 0) */}
      <motion.div
        style={{
          x: headlineX,
          y: headlineY,
          opacity: headlineOpacity,
          scale: headlineScale,
        }}
        className="pointer-events-none absolute inset-0 z-[15] flex flex-col items-center justify-center text-center px-6 will-change-transform"
      >
        <span className="text-[10px] sm:text-[11px] tracking-[0.32em] uppercase text-[#C8A98E] mb-3">
          Portfólio · Projetos
        </span>
        <h2 className="font-display text-[clamp(2.8rem,6.6vw,5.6rem)] leading-[0.9] tracking-tight text-[#FAF8F5]">
          PROJETOS
          <br />
          EM FOCO
          <br />
          <span className="text-[#C8A98E]">SELECIONADOS</span>
        </h2>

        <div className="w-7 h-px bg-[#C8A98E]/55 mt-5 mb-3.5" />

        <p className="text-[11px] sm:text-xs font-light leading-relaxed text-[#FAF8F5]/75 max-w-[310px] sm:max-w-[350px]">
          Não importa o tamanho do desafio — cada projeto é construído para unir{' '}
          <span className="text-[#C8A98E] italic">estratégia</span>, clareza e impacto visual.
        </p>
      </motion.div>

      {/* Phase B: Multi-depth scattered panoramic project gallery gliding in on scroll */}
      <div className="relative w-full h-full">
        {PROJECT_SLOTS.map((project) => (
          <ParallaxProjectCard
            key={project.id}
            project={project}
            progressMV={progressMV}
            mouseX={mouseX}
            mouseY={mouseY}
            isHovered={hoveredId === project.id}
            hasAnyHover={hoveredId !== null}
            isSectionNear={isSectionNear}
            isMobile={isMobile}
            onHoverStart={() => {
              if (!isMobile) setHoveredId(project.id);
            }}
            onHoverEnd={() => {
              if (!isMobile) setHoveredId((prev) => (prev === project.id ? null : prev));
            }}
            onSelect={() => {
              if (dragMovedRef.current) return;
              cinemaActiveRef.current = false;
              onUserInteract?.();
              if (project.imageSrc || project.videoSrc) {
                setExpandedProject(project);
              }
            }}
          />
        ))}
      </div>

      {/* Lightbox modal when a project with an image or video is clicked */}
      <AnimatePresence>
        {expandedProject && (expandedProject.imageSrc || expandedProject.videoSrc) && (
          <motion.div
            role="dialog"
            aria-modal="true"
            data-touch-ignore="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: FLUID_EASE }}
            onClick={() => setExpandedProject(null)}
            className="fixed inset-0 z-50 bg-[#1E352F]/95 flex items-center justify-center p-5 sm:p-12 cursor-zoom-out"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.35, ease: FLUID_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-5xl w-full flex flex-col items-center cursor-default"
            >
              {expandedProject.videoSrc ? (
                <video
                  src={expandedProject.videoSrc}
                  poster={expandedProject.videoPosterSrc}
                  autoPlay
                  loop
                  muted
                  playsInline
                  controls
                  className="max-h-[78vh] max-w-full object-contain rounded-xl border border-[#C8A98E]/25"
                />
              ) : (
                <picture className="w-full flex justify-center">
                  {expandedProject.imageWebpSrc && (
                    <source srcSet={expandedProject.imageWebpSrc} type="image/webp" />
                  )}
                  <img
                    src={expandedProject.imageSrc}
                    alt={expandedProject.title}
                    width={expandedProject.imageWidth ?? 1280}
                    height={expandedProject.imageHeight ?? 720}
                    decoding="async"
                    className="w-full max-h-[78vh] object-contain rounded-xl border border-[#C8A98E]/25"
                  />
                </picture>
              )}
              <div className="w-full mt-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 text-[#FAF8F5]/80">
                <div className="max-w-2xl">
                  <div>
                    <span className="text-[10px] tracking-[0.22em] uppercase text-[#C8A98E] mr-3">
                      {expandedProject.number}
                    </span>
                    <span className="font-display text-2xl tracking-tight text-[#FAF8F5]">
                      {expandedProject.title}
                    </span>
                  </div>
                  {expandedProject.footnote && (
                    <p className="mt-1.5 text-xs sm:text-sm font-light leading-relaxed text-[#FAF8F5]/75">
                      {expandedProject.footnote}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setExpandedProject(null)}
                  className="self-start text-[11px] tracking-[0.22em] uppercase text-[#C8A98E] hover:text-[#FAF8F5] transition-colors shrink-0"
                >
                  Fechar ×
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default memo(FourthPage);
