import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue } from 'framer-motion';
import gsap from 'gsap';
import GrainOverlay from '../components/GrainOverlay';
import Hero from '../components/Hero';
import { cinemaAudio } from '../utils/cinemaAudio';

// Code-split below-the-fold sections & heavy velvet curtain canvas so initial Hero LCP stays ultra-fast,
// then silently prefetch all chunks during idle time right after first paint so navigation has 0ms stall.
const loadSecondPage = () => import('../components/SecondPage');
const loadThirdPage = () => import('../components/ThirdPage');
const loadFourthPage = () => import('../components/FourthPage');
const loadFifthPage = () => import('../components/FifthPage');
const loadSixthPage = () => import('../components/SixthPage');
const loadSeventhPage = () => import('../components/SeventhPage');
const loadFinaleCurtain = () => import('../components/FinaleCurtainTransition');

const SecondPage = lazy(loadSecondPage);
const ThirdPage = lazy(loadThirdPage);
const FourthPage = lazy(loadFourthPage);
const FifthPage = lazy(loadFifthPage);
const SixthPage = lazy(loadSixthPage);
const SeventhPage = lazy(loadSeventhPage);
const FinaleCurtainTransition = lazy(loadFinaleCurtain);

const PAGE_FALLBACK = <section className="h-[100dvh] w-screen min-w-[100vw] shrink-0 bg-[#1E352F]" />;

type MovieStatus = 'idle' | 'playing' | 'paused' | 'ended';
type FinaleCurtainStage = 'hidden' | 'closed' | 'opening';

interface CinemaSlate {
  chapter: string;
  title: string;
}

// Unified Cinema Timeline (every scene shares the exact same liquid 4-beat dip-to-black choreography):
//   1. Smooth 0.72s dip to pure #0a0a0a black + subtle viewport lens exhale + letterbox breathe (18px -> 42px)
//   2. Staggered chapter slate floats onto pure solid black (zero bleed from underlying pages)
//   3. Behind the closed curtain, camera glides smoothly (power3.inOut) and target scene resets cleanly
//   4. Title dissolves into pure black (0 exit delay), followed by ONE continuous 1.05s silky veil lift into the landing scene
//
// CENA 01 — SOBRE MIM           (Page 2, 18.6s ArthurBioReel)
// CENA 02 — O QUE EU FAÇO       (Page 3, 30.0s 5 x 6s specialties)
// CENA 03 — PROJETOS            (Page 4, 18.0s intro hold + 8-card parallax panorama)
// CENA 04 — FERRAMENTAS         (Page 5, 16.5s invisible-mouse clockwise spotlight across 11 logos)
// CENA 05 — CERTIFICADOS        (Page 6, 28.0s 10 x 2.8s interactive layered certificate deck)
// CENA 06 — CONTATO             (Page 7, closing credits & contact)
const SLATE_PRE_PAN_MS = 820;
const PAN_DURATION_MS = 2_150;
const SLATE_TEXT_HOLD_MS = 1_950;
const SCENE_RESET_OFFSET_MS = 2_300;
const CURTAIN_OPEN_OFFSET_MS = 2_380;

const PAGE2_DWELL_MS = 18_600;
const PAGE3_DWELL_MS = 30_000;
const PAGE4_DWELL_MS = 18_000;
const PAGE5_DWELL_MS = 16_500;
const PAGE6_DWELL_MS = 28_000;

interface CinemaTransition {
  cueId: number;
  pageIndex: number;
  chapter: string;
  title: string;
  slateStartMs: number;
  panStartMs: number;
  resetMs: number;
  arriveMs: number;
}

const T1_SLATE = 0;
const T1_PAN = T1_SLATE + SLATE_PRE_PAN_MS;
const T1_RESET = T1_SLATE + SCENE_RESET_OFFSET_MS;
const T1_ARRIVE = T1_PAN + PAN_DURATION_MS;

const T2_SLATE = T1_ARRIVE + PAGE2_DWELL_MS;
const T2_PAN = T2_SLATE + SLATE_PRE_PAN_MS;
const T2_RESET = T2_SLATE + SCENE_RESET_OFFSET_MS;
const T2_ARRIVE = T2_PAN + PAN_DURATION_MS;

const T3_SLATE = T2_ARRIVE + PAGE3_DWELL_MS;
const T3_PAN = T3_SLATE + SLATE_PRE_PAN_MS;
const T3_RESET = T3_SLATE + SCENE_RESET_OFFSET_MS;
const T3_ARRIVE = T3_PAN + PAN_DURATION_MS;

const T4_SLATE = T3_ARRIVE + PAGE4_DWELL_MS;
const T4_PAN = T4_SLATE + SLATE_PRE_PAN_MS;
const T4_RESET = T4_SLATE + SCENE_RESET_OFFSET_MS;
const T4_ARRIVE = T4_PAN + PAN_DURATION_MS;

const T5_SLATE = T4_ARRIVE + PAGE5_DWELL_MS;
const T5_PAN = T5_SLATE + SLATE_PRE_PAN_MS;
const T5_RESET = T5_SLATE + SCENE_RESET_OFFSET_MS;
const T5_ARRIVE = T5_PAN + PAN_DURATION_MS;

const T6_SLATE = T5_ARRIVE + PAGE6_DWELL_MS;
const T6_PAN = T6_SLATE + SLATE_PRE_PAN_MS;
const T6_ARRIVE = T6_PAN + PAN_DURATION_MS;

const TOTAL_MOVIE_MS = T6_ARRIVE + 500;

// CENA 01 -> CENA 05 share the automatic silky blackout transition;
// CENA 06 (Contato) uses the exclusive interactive split-curtain transition (FinaleCurtainTransition).
const CINEMA_TRANSITIONS: CinemaTransition[] = [
  { cueId: 1, pageIndex: 1, chapter: 'CENA 01', title: 'SOBRE MIM', slateStartMs: T1_SLATE, panStartMs: T1_PAN, resetMs: T1_RESET, arriveMs: T1_ARRIVE },
  { cueId: 2, pageIndex: 2, chapter: 'CENA 02', title: 'O QUE EU FAÇO', slateStartMs: T2_SLATE, panStartMs: T2_PAN, resetMs: T2_RESET, arriveMs: T2_ARRIVE },
  { cueId: 3, pageIndex: 3, chapter: 'CENA 03', title: 'PROJETOS', slateStartMs: T3_SLATE, panStartMs: T3_PAN, resetMs: T3_RESET, arriveMs: T3_ARRIVE },
  { cueId: 4, pageIndex: 4, chapter: 'CENA 04', title: 'FERRAMENTAS', slateStartMs: T4_SLATE, panStartMs: T4_PAN, resetMs: T4_RESET, arriveMs: T4_ARRIVE },
  { cueId: 5, pageIndex: 5, chapter: 'CENA 05', title: 'CERTIFICADOS', slateStartMs: T5_SLATE, panStartMs: T5_PAN, resetMs: T5_RESET, arriveMs: T5_ARRIVE },
];

const FLUID_EASE = [0.22, 1, 0.36, 1] as const;
const CURTAIN_IN_EASE = [0.4, 0, 0.2, 1] as const;
const TEXT_OUT_EASE = [0.4, 0, 0.85, 1] as const;

export default function Index() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const scrollLockedRef = useRef(true);
  const movieStatusRef = useRef<MovieStatus>('idle');
  const movieElapsedRef = useRef(0);
  const cameraTweenRef = useRef<gsap.core.Animation | null>(null);
  const lastMovieCueRef = useRef<number>(-1);
  const slateTimerRef = useRef<number | null>(null);
  const curtainTimerRef = useRef<number | null>(null);
  const finalePanTimerRef = useRef<number | null>(null);
  const finaleStageRef = useRef<FinaleCurtainStage>('hidden');

  // Unified virtual scroll engine:
  // - Pages 1..6 glide horizontally (with Page 4 natively pinned during its 0 -> 1 panorama)
  // - Page 6 -> Page 7 breaks the horizontal axis and rises Page 7 vertically from bottom to top (0 -> 1)
  const page4ProgressMV = useMotionValue(0);
  const page7ProgressMV = useMotionValue(0);
  // GPU-driven progress MotionValue eliminates 60fps root React re-renders during Cinema Mode
  const movieProgressMV = useMotionValue(0);
  const currentVirtualRef = useRef(0);
  const targetVirtualRef = useRef(0);
  const isVirtualAnimatingRef = useRef(false);
  const virtualRafRef = useRef<number | null>(null);
  const isProgrammaticScrollRef = useRef(false);

  const [activePage, setActivePage] = useState(0);
  const activePageRef = useRef(0);
  useEffect(() => {
    activePageRef.current = activePage;
  }, [activePage]);
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [hasChosenMode, setHasChosenMode] = useState(false);
  const [movieStatus, setMovieStatus] = useState<MovieStatus>('idle');
  const [page2ResetKey, setPage2ResetKey] = useState(0);
  const [page3ResetKey, setPage3ResetKey] = useState(0);
  const [page4ResetKey, setPage4ResetKey] = useState(0);
  const [page5ResetKey, setPage5ResetKey] = useState(0);
  const [page6ResetKey, setPage6ResetKey] = useState(0);
  const [isCinemaLaunching, setIsCinemaLaunching] = useState(false);
  const [cinemaSlate, setCinemaSlate] = useState<CinemaSlate | null>(null);
  const [isCurtainClosed, setIsCurtainClosed] = useState(false);
  const [finaleCurtainStage, setFinaleCurtainStage] = useState<FinaleCurtainStage>('hidden');

  const totalPages = 7;
  const isUnlocked = heroRevealed && hasChosenMode;

  useEffect(() => {
    movieStatusRef.current = movieStatus;
  }, [movieStatus]);

  useEffect(() => {
    finaleStageRef.current = finaleCurtainStage;
  }, [finaleCurtainStage]);

  useEffect(() => {
    scrollLockedRef.current = !isUnlocked;
    if (!isUnlocked && scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = 0;
    }
  }, [isUnlocked]);

  // Silently prefetch below-the-fold page chunks during idle time right after initial Hero paint
  useEffect(() => {
    const prefetchAll = () => {
      void loadSecondPage();
      void loadThirdPage();
      void loadFourthPage();
      void loadFifthPage();
      void loadSixthPage();
      void loadSeventhPage();
      void loadFinaleCurtain();
    };

    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(prefetchAll, { timeout: 2000 });
      return () => win.cancelIdleCallback?.(id);
    }

    const timer = window.setTimeout(prefetchAll, 600);
    return () => window.clearTimeout(timer);
  }, []);

  // Trigger musical closing cadence when arriving on the final page (Contato),
  // and gently resume the score if the user navigates back to earlier sections.
  useEffect(() => {
    if (!isUnlocked) return;
    if (activePage === totalPages - 1) {
      if (movieStatus !== 'playing') {
        cinemaAudio.playEndingFinale();
      }
    } else {
      cinemaAudio.resumeScore();
    }
  }, [activePage, isUnlocked, movieStatus, totalPages]);

  const clearSlateTimer = useCallback(() => {
    if (slateTimerRef.current !== null) {
      window.clearTimeout(slateTimerRef.current);
      slateTimerRef.current = null;
    }
    if (curtainTimerRef.current !== null) {
      window.clearTimeout(curtainTimerRef.current);
      curtainTimerRef.current = null;
    }
    if (finalePanTimerRef.current !== null) {
      window.clearTimeout(finalePanTimerRef.current);
      finalePanTimerRef.current = null;
    }
  }, []);

  const flashCinemaSlate = useCallback(
    (chapter: string, title: string, isOpeningLaunch = false) => {
      clearSlateTimer();
      setIsCurtainClosed(true);
      setCinemaSlate({ chapter, title });
      cinemaAudio.playSceneTransition(isOpeningLaunch);

      // 1) Fade chapter typography gently into pure black BEFORE lifting the curtain
      slateTimerRef.current = window.setTimeout(() => {
        setCinemaSlate(null);
        slateTimerRef.current = null;
      }, SLATE_TEXT_HOLD_MS);

      // 2) Lift the solid #0a0a0a blackout curtain in ONE uninterrupted silky dissolve
      curtainTimerRef.current = window.setTimeout(() => {
        setIsCurtainClosed(false);
        curtainTimerRef.current = null;
      }, CURTAIN_OPEN_OFFSET_MS);
    },
    [clearSlateTimer],
  );

  const killCameraTween = useCallback(() => {
    if (cameraTweenRef.current) {
      cameraTweenRef.current.kill();
      cameraTweenRef.current = null;
    }
  }, []);

  const getPanoramaSpan = useCallback((pageWidth: number) => {
    const isCompact = pageWidth < 768;
    return Math.round(pageWidth * (isCompact ? 4.1 : 2.2));
  }, []);
  const getContactRiseSpan = useCallback(
    (pageWidth: number) => Math.round(Math.max(window.innerHeight * 1.05, pageWidth * 0.92)),
    [],
  );

  const syncVirtualToPage = useCallback(
    (pageIndex: number, page4Progress?: number, page7Progress?: number) => {
      const container = scrollContainerRef.current;
      const w = container?.clientWidth || window.innerWidth || 1024;
      const span4 = getPanoramaSpan(w);
      const span7 = getContactRiseSpan(w);
      let v = 0;
      if (pageIndex < 3) {
        v = pageIndex * w;
        page4ProgressMV.set(0);
        page7ProgressMV.set(0);
      } else if (pageIndex === 3) {
        const p4 = Math.max(0, Math.min(1, page4Progress ?? 0));
        v = 3 * w + p4 * span4;
        page4ProgressMV.set(p4);
        page7ProgressMV.set(0);
      } else if (pageIndex < 6) {
        v = pageIndex * w + span4;
        page4ProgressMV.set(1);
        page7ProgressMV.set(0);
      } else {
        const p7 = Math.max(0, Math.min(1, page7Progress ?? 1));
        v = 5 * w + span4 + p7 * span7;
        page4ProgressMV.set(1);
        page7ProgressMV.set(p7);
        if (container) {
          isProgrammaticScrollRef.current = true;
          container.scrollLeft = 5 * w;
          isProgrammaticScrollRef.current = false;
        }
        setActivePage(p7 >= 0.45 ? 6 : 5);
      }
      currentVirtualRef.current = v;
      targetVirtualRef.current = v;
    },
    [getContactRiseSpan, getPanoramaSpan, page4ProgressMV, page7ProgressMV],
  );

  const applyVirtualScroll = useCallback(
    (v: number) => {
      const container = scrollContainerRef.current;
      if (!container || container.clientWidth <= 0) return;
      const w = container.clientWidth;
      const span4 = getPanoramaSpan(w);
      const span7 = getContactRiseSpan(w);
      const p4Start = 3 * w;
      const p4End = p4Start + span4;
      const p7Start = 5 * w + span4;
      const maxVirtual = p7Start + span7;
      const clamped = Math.max(0, Math.min(maxVirtual, v));

      currentVirtualRef.current = clamped;

      let domLeft = 0;
      let p4 = 0;
      let p7 = 0;
      let nextActivePage = 0;

      if (clamped <= p4Start) {
        domLeft = clamped;
        p4 = 0;
        p7 = 0;
        nextActivePage = Math.round(domLeft / w);
      } else if (clamped < p4End) {
        domLeft = p4Start;
        p4 = (clamped - p4Start) / span4;
        p7 = 0;
        nextActivePage = 3;
      } else if (clamped <= p7Start) {
        domLeft = clamped - span4;
        p4 = 1;
        p7 = 0;
        nextActivePage = Math.round(domLeft / w);
      } else {
        domLeft = 5 * w;
        p4 = 1;
        p7 = (clamped - p7Start) / span7;
        nextActivePage = p7 >= 0.45 ? 6 : 5;
      }

      isProgrammaticScrollRef.current = true;
      container.scrollLeft = domLeft;
      page4ProgressMV.set(p4);
      page7ProgressMV.set(p7);
      setActivePage((prev) => (prev === nextActivePage ? prev : nextActivePage));
      isProgrammaticScrollRef.current = false;
    },
    [getContactRiseSpan, getPanoramaSpan, page4ProgressMV, page7ProgressMV],
  );

  const stopVirtualInertia = useCallback(() => {
    if (virtualRafRef.current !== null) {
      window.cancelAnimationFrame(virtualRafRef.current);
      virtualRafRef.current = null;
    }
    isVirtualAnimatingRef.current = false;
  }, []);

  const scrubPage4Progress = useCallback(
    (nextProgress: number) => {
      const container = scrollContainerRef.current;
      if (!container || container.clientWidth <= 0) return;
      stopVirtualInertia();
      const w = container.clientWidth;
      const span = getPanoramaSpan(w);
      const clampedP = Math.max(0, Math.min(1, nextProgress));
      const v = 3 * w + clampedP * span;
      targetVirtualRef.current = v;
      applyVirtualScroll(v);
    },
    [applyVirtualScroll, getPanoramaSpan, stopVirtualInertia],
  );

  const panToPage = useCallback(
    (pageIndex: number, durationSec = PAN_DURATION_MS / 1000, ease = 'power3.inOut') => {
      const container = scrollContainerRef.current;
      if (!container || container.clientWidth <= 0) return;
      killCameraTween();
      stopVirtualInertia();

      const w = container.clientWidth;
      const span4 = getPanoramaSpan(w);
      const span7 = getContactRiseSpan(w);
      const currentP7 = page7ProgressMV.get();

      // Target = Page 7 (Contato): glides horizontally to Page 6 if needed, then rises vertically bottom -> top
      if (pageIndex === 6) {
        const proxy = { p: currentP7 };
        const needsHorizontal = Math.abs(container.scrollLeft - 5 * w) > 2;
        if (needsHorizontal) {
          const tl = gsap.timeline({
            onComplete: () => {
              cameraTweenRef.current = null;
              syncVirtualToPage(6, 1, 1);
            },
          });
          tl.to(container, {
            scrollLeft: 5 * w,
            duration: Math.max(0.55, durationSec * 0.65),
            ease,
          }).to(
            proxy,
            {
              p: 1,
              duration: Math.max(0.75, durationSec * 0.85),
              ease: 'power3.inOut',
              onUpdate: () => applyVirtualScroll(5 * w + span4 + proxy.p * span7),
            },
            '-=0.18',
          );
          cameraTweenRef.current = tl;
        } else {
          cameraTweenRef.current = gsap.to(proxy, {
            p: 1,
            duration: Math.max(0.85, durationSec),
            ease,
            onUpdate: () => applyVirtualScroll(5 * w + span4 + proxy.p * span7),
            onComplete: () => {
              cameraTweenRef.current = null;
              syncVirtualToPage(6, 1, 1);
            },
          });
        }
        return;
      }

      // Leaving Page 7 vertically downward (then optionally gliding horizontally left to target page)
      if (currentP7 > 0.01) {
        const proxy = { p: currentP7 };
        if (pageIndex === 5) {
          cameraTweenRef.current = gsap.to(proxy, {
            p: 0,
            duration: Math.max(0.8, durationSec),
            ease,
            onUpdate: () => applyVirtualScroll(5 * w + span4 + proxy.p * span7),
            onComplete: () => {
              cameraTweenRef.current = null;
              syncVirtualToPage(5);
            },
          });
        } else {
          const tl = gsap.timeline({
            onComplete: () => {
              cameraTweenRef.current = null;
              syncVirtualToPage(pageIndex, pageIndex === 3 ? 0 : undefined, 0);
            },
          });
          tl.to(proxy, {
            p: 0,
            duration: 0.55,
            ease: 'power2.inOut',
            onUpdate: () => applyVirtualScroll(5 * w + span4 + proxy.p * span7),
          }).to(
            container,
            {
              scrollLeft: w * pageIndex,
              duration: durationSec,
              ease,
            },
            '-=0.12',
          );
          cameraTweenRef.current = tl;
        }
        return;
      }

      // Standard horizontal pan across Pages 1..6
      cameraTweenRef.current = gsap.to(container, {
        scrollLeft: w * pageIndex,
        duration: durationSec,
        ease,
        onComplete: () => {
          cameraTweenRef.current = null;
          syncVirtualToPage(pageIndex, pageIndex === 3 ? 0 : undefined, 0);
        },
      });
    },
    [
      applyVirtualScroll,
      getContactRiseSpan,
      getPanoramaSpan,
      killCameraTween,
      page7ProgressMV,
      stopVirtualInertia,
      syncVirtualToPage,
    ],
  );

  const pauseMovieForManualControl = useCallback(() => {
    if (movieStatusRef.current === 'playing' || finaleStageRef.current !== 'hidden') {
      killCameraTween();
      clearSlateTimer();
      setCinemaSlate(null);
      setIsCurtainClosed(false);
      setFinaleCurtainStage('hidden');
      setIsCinemaLaunching(false);
      if (movieStatusRef.current === 'playing') {
        setMovieStatus('paused');
      }
    }
  }, [clearSlateTimer, killCameraTween]);

  const startMovie = useCallback(() => {
    if (!heroRevealed) return;
    scrollLockedRef.current = false;
    setHasChosenMode(true);
    killCameraTween();
    clearSlateTimer();
    setFinaleCurtainStage('hidden');
    movieElapsedRef.current = 0;
    lastMovieCueRef.current = 10; // Cue 1 slate already fired below
    movieProgressMV.set(0);
    setPage2ResetKey((k) => k + 1);
    setIsCinemaLaunching(true);
    setMovieStatus('playing');
    flashCinemaSlate('CENA 01', 'SOBRE MIM', true);
  }, [clearSlateTimer, flashCinemaSlate, heroRevealed, killCameraTween, movieProgressMV]);

  const startExplore = useCallback(() => {
    if (!heroRevealed) return;
    scrollLockedRef.current = false;
    setHasChosenMode(true);
    killCameraTween();
    clearSlateTimer();
    setCinemaSlate(null);
    setIsCurtainClosed(false);
    setFinaleCurtainStage('hidden');
    setIsCinemaLaunching(false);
    setMovieStatus('idle');
    setPage2ResetKey((k) => k + 1);
    panToPage(1, 1.15, 'power3.inOut');
  }, [clearSlateTimer, heroRevealed, killCameraTween, panToPage]);

  const replayMovie = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    killCameraTween();
    clearSlateTimer();
    setCinemaSlate(null);
    setIsCurtainClosed(false);
    setFinaleCurtainStage('hidden');
    setIsCinemaLaunching(false);
    setMovieStatus('idle');
    movieElapsedRef.current = 0;
    lastMovieCueRef.current = -1;
    movieProgressMV.set(0);
    cinemaAudio.resumeScore();

    const w = container.clientWidth || window.innerWidth || 1024;
    const span4 = getPanoramaSpan(w);
    const span7 = getContactRiseSpan(w);
    const currentP7 = page7ProgressMV.get();

    if (currentP7 > 0.01) {
      const proxy = { p: currentP7 };
      const tl = gsap.timeline({
        onComplete: () => {
          cameraTweenRef.current = null;
          syncVirtualToPage(0, 0, 0);
          startMovie();
        },
      });
      tl.to(proxy, {
        p: 0,
        duration: 0.55,
        ease: 'power2.inOut',
        onUpdate: () => applyVirtualScroll(5 * w + span4 + proxy.p * span7),
      }).to(
        container,
        {
          scrollLeft: 0,
          duration: 1.25,
          ease: 'power3.inOut',
        },
        '-=0.12',
      );
      cameraTweenRef.current = tl;
    } else {
      cameraTweenRef.current = gsap.to(container, {
        scrollLeft: 0,
        duration: 1.4,
        ease: 'power3.inOut',
        onComplete: () => {
          cameraTweenRef.current = null;
          syncVirtualToPage(0, 0, 0);
          startMovie();
        },
      });
    }
  }, [
    applyVirtualScroll,
    clearSlateTimer,
    getContactRiseSpan,
    getPanoramaSpan,
    killCameraTween,
    page7ProgressMV,
    startMovie,
    syncVirtualToPage,
  ]);

  const toggleMoviePlayPause = useCallback(() => {
    if (movieStatusRef.current === 'playing') {
      killCameraTween();
      clearSlateTimer();
      setCinemaSlate(null);
      setIsCurtainClosed(false);
      setFinaleCurtainStage('hidden');
      setIsCinemaLaunching(false);
      setMovieStatus('paused');
    } else if (movieStatusRef.current === 'paused') {
      const container = scrollContainerRef.current;
      if (container && container.clientWidth > 0) {
        const currentPage =
          page7ProgressMV.get() >= 0.45
            ? 6
            : Math.round(container.scrollLeft / container.clientWidth);
        if (currentPage === 0) {
          startMovie();
          return;
        }
        if (currentPage === 1 && movieElapsedRef.current > T2_SLATE) {
          movieElapsedRef.current = T1_ARRIVE;
          lastMovieCueRef.current = 12;
        } else if (
          currentPage === 2 &&
          (movieElapsedRef.current < T2_SLATE || movieElapsedRef.current > T3_SLATE)
        ) {
          movieElapsedRef.current = T2_ARRIVE;
          lastMovieCueRef.current = 22;
        } else if (
          currentPage === 3 &&
          (movieElapsedRef.current < T3_SLATE || movieElapsedRef.current > T4_SLATE)
        ) {
          movieElapsedRef.current = T3_ARRIVE;
          lastMovieCueRef.current = 32;
        } else if (
          currentPage === 4 &&
          (movieElapsedRef.current < T4_SLATE || movieElapsedRef.current > T5_SLATE)
        ) {
          movieElapsedRef.current = T4_ARRIVE;
          lastMovieCueRef.current = 42;
        } else if (
          currentPage === 5 &&
          (movieElapsedRef.current < T5_SLATE || movieElapsedRef.current > T6_SLATE)
        ) {
          movieElapsedRef.current = T5_ARRIVE;
          lastMovieCueRef.current = 52;
        } else if (currentPage === 6) {
          replayMovie();
          return;
        }
      }
      setMovieStatus('playing');
    } else if (movieStatusRef.current === 'ended' || movieStatusRef.current === 'idle') {
      replayMovie();
    }
  }, [clearSlateTimer, killCameraTween, page7ProgressMV, replayMovie, startMovie]);

  const handleFinaleCommitOpen = useCallback(() => {
    setFinaleCurtainStage('opening');
    cinemaAudio.playEndingFinale();

    // Ensure Page 7 (Contato) is cleanly positioned at y=0 right behind the parting velvet curtains
    syncVirtualToPage(6, 1, 1);
  }, [syncVirtualToPage]);

  const handleFinaleOpenComplete = useCallback(() => {
    setFinaleCurtainStage('hidden');
    movieElapsedRef.current = TOTAL_MOVIE_MS;
    movieProgressMV.set(1);
    setMovieStatus('ended');
  }, [movieProgressMV]);

  // Master cinema playback loop: applies the silky blackout transition to CENA 01 -> 05,
  // and hands CENA 06 (Contato) over to the exclusive interactive split-curtain transition.
  useEffect(() => {
    if (movieStatus !== 'playing') return;

    let rafId = 0;
    let lastNow: number | null = null;

    const resetPageForScene = (pageIndex: number) => {
      if (pageIndex === 1) {
        setIsCinemaLaunching(false);
        setPage2ResetKey((k) => k + 1);
      } else if (pageIndex === 2) {
        setPage3ResetKey((k) => k + 1);
      } else if (pageIndex === 3) {
        setPage4ResetKey((k) => k + 1);
      } else if (pageIndex === 4) {
        setPage5ResetKey((k) => k + 1);
      } else if (pageIndex === 5) {
        setPage6ResetKey((k) => k + 1);
      }
    };

    const tick = (now: number) => {
      if (lastNow === null) lastNow = now;
      const delta = Math.min(100, now - lastNow);
      lastNow = now;

      // Once the interactive finale curtain is active, hold the cinema clock until the visitor parts it
      if (finaleStageRef.current !== 'hidden') {
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const nextElapsed = movieElapsedRef.current + delta;
      movieElapsedRef.current = nextElapsed;
      movieProgressMV.set(Math.min(1, nextElapsed / TOTAL_MOVIE_MS));

      for (const t of CINEMA_TRANSITIONS) {
        const slateCode = t.cueId * 10;
        const panCode = t.cueId * 10 + 1;
        const resetCode = t.cueId * 10 + 2;

        // 1) Silky dip to solid #0a0a0a black + staggered chapter slate BEFORE camera glides
        if (nextElapsed >= t.slateStartMs && lastMovieCueRef.current < slateCode) {
          lastMovieCueRef.current = slateCode;
          flashCinemaSlate(t.chapter, t.title);
        }

        // 2) Smooth power3.inOut camera glide starts once blackout is 100% opaque
        if (nextElapsed >= t.panStartMs && lastMovieCueRef.current < panCode) {
          lastMovieCueRef.current = panCode;
          panToPage(t.pageIndex, PAN_DURATION_MS / 1000, 'power3.inOut');
        }

        // 3) Quietly reset target scene from beat 1 right before the curtain dissolves open
        if (nextElapsed >= t.resetMs && lastMovieCueRef.current < resetCode) {
          lastMovieCueRef.current = resetCode;
          resetPageForScene(t.pageIndex);
        }
      }

      // Exclusive CENA FINAL (Page 6 -> Page 7): close interactive split curtains, reposition quietly to Contato behind them,
      // and invite the visitor to drag or hold to open the final scene.
      if (nextElapsed >= T6_SLATE && lastMovieCueRef.current < 60) {
        lastMovieCueRef.current = 60;
        clearSlateTimer();
        setCinemaSlate(null);
        setIsCurtainClosed(false);
        setFinaleCurtainStage('closed');
        cinemaAudio.playFinaleGateEnter();

        // Once the split velvet curtains finish fading in (0.78s), seat Page 7 quietly behind them
        finalePanTimerRef.current = window.setTimeout(() => {
          finalePanTimerRef.current = null;
          syncVirtualToPage(6, 1, 1);
        }, 780);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [clearSlateTimer, flashCinemaSlate, movieProgressMV, movieStatus, panToPage, syncVirtualToPage]);

  // Unified manual scroll, wheel, and keyboard controls:
  // Horizontal Pages 1..6 (Page 4 pinned panorama) + Vertical Bottom-to-Top rise for Page 7 (Contato)
  useEffect(() => {
    const viewport = viewportRef.current;
    const container = scrollContainerRef.current;
    if (!viewport || !container) return;

    container.scrollLeft = 0;
    currentVirtualRef.current = 0;
    targetVirtualRef.current = 0;
    page4ProgressMV.set(0);
    page7ProgressMV.set(0);

    const animateVirtualScroll = () => {
      if (scrollLockedRef.current || cameraTweenRef.current) {
        isVirtualAnimatingRef.current = false;
        virtualRafRef.current = null;
        return;
      }

      const current = currentVirtualRef.current;
      const target = targetVirtualRef.current;
      const diff = target - current;

      if (Math.abs(diff) < 0.5) {
        applyVirtualScroll(target);
        isVirtualAnimatingRef.current = false;
        virtualRafRef.current = null;
        return;
      }

      applyVirtualScroll(current + diff * 0.14);
      virtualRafRef.current = window.requestAnimationFrame(animateVirtualScroll);
    };

    const handleWheel = (e: WheelEvent) => {
      if (finaleStageRef.current !== 'hidden') {
        e.preventDefault();
        return;
      }

      if (scrollLockedRef.current) {
        e.preventDefault();
        container.scrollLeft = 0;
        currentVirtualRef.current = 0;
        targetVirtualRef.current = 0;
        return;
      }

      pauseMovieForManualControl();

      const isVerticalWheel = Math.abs(e.deltaY) >= Math.abs(e.deltaX);
      const rawDelta = isVerticalWheel ? e.deltaY : e.deltaX;
      if (rawDelta === 0) return;

      e.preventDefault();

      const w = container.clientWidth;
      if (w <= 0) return;
      const span4 = getPanoramaSpan(w);
      const span7 = getContactRiseSpan(w);
      const maxVirtual = 5 * w + span4 + span7;

      if (!isVirtualAnimatingRef.current) {
        targetVirtualRef.current = currentVirtualRef.current;
      }

      const multiplier = isVerticalWheel ? 2.1 : 1.35;
      targetVirtualRef.current = Math.max(
        0,
        Math.min(maxVirtual, targetVirtualRef.current + rawDelta * multiplier),
      );

      if (!isVirtualAnimatingRef.current) {
        isVirtualAnimatingRef.current = true;
        virtualRafRef.current = window.requestAnimationFrame(animateVirtualScroll);
      }
    };

    const handleScroll = () => {
      if (scrollLockedRef.current) {
        if (container.scrollLeft !== 0) {
          container.scrollLeft = 0;
        }
        return;
      }

      if (container.clientWidth > 0 && page7ProgressMV.get() < 0.45) {
        const nextPage = Math.round(container.scrollLeft / container.clientWidth);
        setActivePage((prev) => (prev === nextPage ? prev : nextPage));
      }

      // Sync virtual scroll only when scroll came from native touch/scrollbar drag (not our own virtual loop)
      if (!isProgrammaticScrollRef.current && !isVirtualAnimatingRef.current && !cameraTweenRef.current) {
        const w = container.clientWidth;
        const span4 = getPanoramaSpan(w);
        const span7 = getContactRiseSpan(w);
        const domLeft = container.scrollLeft;
        const p4Start = 3 * w;
        const nextVirtual =
          domLeft < p4Start
            ? domLeft
            : domLeft === p4Start
              ? p4Start + page4ProgressMV.get() * span4
              : domLeft + span4 + page7ProgressMV.get() * span7;
        currentVirtualRef.current = nextVirtual;
        targetVirtualRef.current = nextVirtual;
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (scrollLockedRef.current) {
        if (
          ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', ' ', 'PageDown', 'PageUp', 'Home', 'End'].includes(
            e.key,
          )
        ) {
          e.preventDefault();
        }
        return;
      }

      if (e.key === ' ' && movieStatusRef.current !== 'idle') {
        e.preventDefault();
        toggleMoviePlayPause();
        return;
      }

      const pageWidth = container.clientWidth;
      const isPage7Open = page7ProgressMV.get() >= 0.45;
      const currentPage = isPage7Open ? 6 : Math.round(container.scrollLeft / pageWidth);
      const maxPage = totalPages - 1;

      if (e.key === 'ArrowRight' || (e.key === 'ArrowDown' && currentPage === 5)) {
        e.preventDefault();
        pauseMovieForManualControl();
        const nextPage = Math.min(maxPage, currentPage + 1);
        panToPage(nextPage, 0.95, 'power3.inOut');
      } else if (e.key === 'ArrowLeft' || (e.key === 'ArrowUp' && currentPage === 6)) {
        e.preventDefault();
        pauseMovieForManualControl();
        const prevPage = Math.max(0, currentPage - 1);
        panToPage(prevPage, 0.95, 'power3.inOut');
      }
    };

    // Unified mobile touch-drag engine with silky momentum:
    // Allows swiping left/right OR up/down on phones & tablets to glide effortlessly through
    // Pages 1..3 -> Page 4 pinned panorama (all 8 projects) -> Pages 5..6 -> Page 7 vertical rise.
    let touchActive = false;
    let touchTracking = false;
    let touchLastX = 0;
    let touchLastY = 0;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchVelocity = 0;
    let touchLastTime = 0;

    const shouldIgnoreTouchTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(
        target.closest('[data-touch-ignore="true"], [role="dialog"], [role="slider"]'),
      );
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        touchActive = false;
        touchTracking = false;
        return;
      }
      if (finaleStageRef.current !== 'hidden' || scrollLockedRef.current) return;
      if (shouldIgnoreTouchTarget(e.target)) return;

      const t = e.touches[0];
      touchActive = true;
      touchTracking = false;
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      touchLastX = t.clientX;
      touchLastY = t.clientY;
      touchVelocity = 0;
      touchLastTime = performance.now();
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!touchActive || e.touches.length !== 1) return;
      if (finaleStageRef.current !== 'hidden' || scrollLockedRef.current) {
        touchActive = false;
        return;
      }

      const t = e.touches[0];
      const totalDx = t.clientX - touchStartX;
      const totalDy = t.clientY - touchStartY;

      // Require a small 6px movement before capturing so taps on buttons/links/cards stay instant
      if (!touchTracking) {
        if (Math.hypot(totalDx, totalDy) < 6) return;
        touchTracking = true;
        pauseMovieForManualControl();
        killCameraTween();
        if (!isVirtualAnimatingRef.current) {
          targetVirtualRef.current = currentVirtualRef.current;
        }
      }

      e.preventDefault();

      const dx = t.clientX - touchLastX;
      const dy = t.clientY - touchLastY;
      touchLastX = t.clientX;
      touchLastY = t.clientY;

      const w = container.clientWidth;
      if (w <= 0) return;
      const span4 = getPanoramaSpan(w);
      const span7 = getContactRiseSpan(w);
      const maxVirtual = 5 * w + span4 + span7;

      // Both horizontal swipe (left = forward) and vertical swipe (up = forward) advance smoothly
      const dominantDelta = Math.abs(dx) >= Math.abs(dy) ? -dx : -dy;
      const step = dominantDelta * 1.35;

      const now = performance.now();
      const dt = Math.max(8, now - touchLastTime);
      touchLastTime = now;
      touchVelocity = touchVelocity * 0.6 + (step / dt) * 0.4;

      targetVirtualRef.current = Math.max(
        0,
        Math.min(maxVirtual, targetVirtualRef.current + step),
      );

      if (!isVirtualAnimatingRef.current) {
        isVirtualAnimatingRef.current = true;
        virtualRafRef.current = window.requestAnimationFrame(animateVirtualScroll);
      }
    };

    const handleTouchEnd = () => {
      if (!touchActive) return;
      const wasTracking = touchTracking;
      touchActive = false;
      touchTracking = false;

      if (!wasTracking || scrollLockedRef.current) return;

      const w = container.clientWidth;
      if (w <= 0) return;
      const span4 = getPanoramaSpan(w);
      const span7 = getContactRiseSpan(w);
      const maxVirtual = 5 * w + span4 + span7;

      // Gentle inertial throw after finger lift
      const momentum = Math.max(-w * 0.85, Math.min(w * 0.85, touchVelocity * 190));
      targetVirtualRef.current = Math.max(
        0,
        Math.min(maxVirtual, targetVirtualRef.current + momentum),
      );

      if (!isVirtualAnimatingRef.current) {
        isVirtualAnimatingRef.current = true;
        virtualRafRef.current = window.requestAnimationFrame(animateVirtualScroll);
      }
    };

    // Keep virtual scroll aligned when mobile browser bars resize or orientation changes
    const handleResize = () => {
      if (scrollLockedRef.current || cameraTweenRef.current) return;
      const p4 = page4ProgressMV.get();
      const p7 = page7ProgressMV.get();
      const pageIdx = p7 >= 0.45 ? 6 : p4 > 0.01 && p4 < 0.99 ? 3 : activePageRef.current;
      syncVirtualToPage(pageIdx, p4, p7);
      applyVirtualScroll(currentVirtualRef.current);
    };

    viewport.addEventListener('wheel', handleWheel, { passive: false });
    viewport.addEventListener('touchstart', handleTouchStart, { passive: true });
    viewport.addEventListener('touchmove', handleTouchMove, { passive: false });
    viewport.addEventListener('touchend', handleTouchEnd, { passive: true });
    viewport.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    container.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);

    return () => {
      viewport.removeEventListener('wheel', handleWheel);
      viewport.removeEventListener('touchstart', handleTouchStart);
      viewport.removeEventListener('touchmove', handleTouchMove);
      viewport.removeEventListener('touchend', handleTouchEnd);
      viewport.removeEventListener('touchcancel', handleTouchEnd);
      container.removeEventListener('scroll', handleScroll);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
      clearSlateTimer();
      killCameraTween();
      stopVirtualInertia();
    };
  }, [
    applyVirtualScroll,
    clearSlateTimer,
    getContactRiseSpan,
    getPanoramaSpan,
    killCameraTween,
    page4ProgressMV,
    page7ProgressMV,
    panToPage,
    pauseMovieForManualControl,
    stopVirtualInertia,
    syncVirtualToPage,
    toggleMoviePlayPause,
    totalPages,
  ]);

  const handleHeroReveal = useCallback(() => {
    setHeroRevealed(true);
  }, []);

  const scrollToPage = useCallback(
    (pageIndex: number) => {
      if (scrollLockedRef.current) return;
      pauseMovieForManualControl();
      panToPage(pageIndex, 0.95, 'power3.inOut');
    },
    [panToPage, pauseMovieForManualControl],
  );

  const isMovieActive = movieStatus !== 'idle';
  const isMoviePaused = movieStatus === 'paused';
  const isFinaleCurtainActive = finaleCurtainStage !== 'hidden';
  const isTransitioningScene = isCurtainClosed || Boolean(cinemaSlate) || isFinaleCurtainActive;
  const showPageIndicator =
    isUnlocked && activePage > 0 && !isTransitioningScene && !isCinemaLaunching;
  const showCinemaHud =
    isMovieActive &&
    heroRevealed &&
    !isCinemaLaunching &&
    cinemaSlate?.chapter !== 'CENA 01';

  const letterboxScaleY =
    movieStatus === 'playing'
      ? finaleCurtainStage === 'opening'
        ? 0
        : isCinemaLaunching || isTransitioningScene
          ? 1
          : 18 / 42
      : 0;

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#1E352F] text-foreground">
      <GrainOverlay />

      {/* Cinema widescreen letterbox bars (GPU scaleY transform, zero layout thrash) */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ scaleY: letterboxScaleY }}
        transition={{ duration: 0.95, ease: FLUID_EASE }}
        className="pointer-events-none fixed top-0 inset-x-0 z-40 h-[42px] origin-top bg-[#13231F] will-change-transform"
      />
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ scaleY: letterboxScaleY }}
        transition={{ duration: 0.95, ease: FLUID_EASE }}
        className="pointer-events-none fixed bottom-0 inset-x-0 z-40 h-[42px] origin-bottom bg-[#13231F] will-change-transform"
      />

      {/* 100% opaque solid #1E352F blackout screen: one continuous silky dip-in (0.72s) and uninterrupted veil lift (1.05s) */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ opacity: isCurtainClosed ? 1 : 0 }}
        transition={{
          duration: isCurtainClosed ? 0.72 : 1.05,
          ease: isCurtainClosed ? CURTAIN_IN_EASE : FLUID_EASE,
        }}
        className="pointer-events-none fixed inset-0 z-30 bg-[#1E352F] will-change-[opacity]"
      />

      {/* Minimalist floating Cinema Chapter Slate on pure solid black (staggered entrance, zero-delay silky exit) */}
      <AnimatePresence mode="wait">
        {cinemaSlate && (
          <motion.div
            key={`${cinemaSlate.chapter}-${cinemaSlate.title}`}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.01 } }}
            exit={{ opacity: 0, transition: { duration: 0.48, ease: TEXT_OUT_EASE } }}
            className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center text-center select-none px-6"
          >
            <motion.span
              initial={{ opacity: 0, y: 10, letterSpacing: '0.52em' }}
              animate={{
                opacity: 1,
                y: 0,
                letterSpacing: '0.4em',
                transition: { duration: 0.75, delay: 0.58, ease: FLUID_EASE },
              }}
              exit={{
                opacity: 0,
                y: -8,
                transition: { duration: 0.4, ease: TEXT_OUT_EASE },
              }}
              className="text-[10px] sm:text-[11px] uppercase text-[#C8A98E] mb-3 will-change-transform"
            >
              {cinemaSlate.chapter}
            </motion.span>
            <motion.span
              initial={{ opacity: 0, y: 16, scale: 0.97, filter: 'blur(8px)' }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                filter: 'blur(0px)',
                transition: { duration: 0.85, delay: 0.66, ease: FLUID_EASE },
              }}
              exit={{
                opacity: 0,
                y: -12,
                scale: 1.025,
                filter: 'blur(6px)',
                transition: { duration: 0.48, ease: TEXT_OUT_EASE },
              }}
              className="font-display text-4xl sm:text-5xl md:text-6xl tracking-tight text-[#FAF8F5] leading-none will-change-transform"
            >
              {cinemaSlate.title}
            </motion.span>
            <motion.span
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{
                scaleX: 1,
                opacity: 1,
                transition: { duration: 0.85, delay: 0.78, ease: FLUID_EASE },
              }}
              exit={{
                scaleX: 0,
                opacity: 0,
                transition: { duration: 0.38, ease: TEXT_OUT_EASE },
              }}
              className="w-12 h-px bg-[#C8A98E]/65 mt-5 origin-center will-change-transform"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Exclusive Interactive Finale Curtain for CENA FINAL -> Page 7 (Contato) */}
      <AnimatePresence>
        {finaleCurtainStage !== 'hidden' && (
          <Suspense fallback={null}>
            <FinaleCurtainTransition
              key="finale-curtain"
              stage={finaleCurtainStage}
              onCommitOpen={handleFinaleCommitOpen}
              onOpenComplete={handleFinaleOpenComplete}
            />
          </Suspense>
        )}
      </AnimatePresence>

      {/* Subtle cinema lens breathe wrapper around BOTH the horizontal track (Pages 1-6) and vertical rising Page 7 */}
      <motion.div
        ref={viewportRef}
        initial={false}
        animate={{ scale: isCurtainClosed || finaleCurtainStage === 'closed' ? 0.982 : 1 }}
        transition={{
          duration: isCurtainClosed || finaleCurtainStage === 'closed' ? 0.85 : 1.15,
          ease: FLUID_EASE,
        }}
        className={`relative z-10 h-[100dvh] w-screen origin-center ${
          isCurtainClosed || isFinaleCurtainActive ? 'will-change-transform' : ''
        }`}
      >
      {/* Horizontal-only scroll track for Pages 1..6 (locked until user chooses an option on Hero) */}
      <main
        ref={scrollContainerRef}
        className={`relative flex flex-nowrap h-[100dvh] w-screen overflow-y-hidden touch-none ${
          isUnlocked ? 'overflow-x-hidden md:overflow-x-auto' : 'overflow-x-hidden'
        }`}
      >
        <Hero
          onHeroReveal={handleHeroReveal}
          onStartMovie={startMovie}
          onStartExplore={startExplore}
          isCinemaLaunching={isCinemaLaunching}
        />

        {/* Page 2 to the right */}
        <Suspense fallback={PAGE_FALLBACK}>
          <SecondPage
            scrollContainerRef={scrollContainerRef}
            paused={isMoviePaused}
            resetKey={page2ResetKey}
          />
        </Suspense>

        {/* Page 3 to the right: interactive specialties + white motion stage */}
        <Suspense fallback={PAGE_FALLBACK}>
          <ThirdPage
            scrollContainerRef={scrollContainerRef}
            externalPaused={isMoviePaused}
            resetKey={page3ResetKey}
            onUserInteract={pauseMovieForManualControl}
          />
        </Suspense>

        {/* Page 4 to the right: panoramic multi-depth project gallery */}
        <Suspense fallback={PAGE_FALLBACK}>
          <FourthPage
            progressMV={page4ProgressMV}
            externalPaused={isMoviePaused}
            resetKey={page4ResetKey}
            onScrubProgress={scrubPage4Progress}
            onUserInteract={pauseMovieForManualControl}
          />
        </Suspense>

        {/* Page 5 to the right: floating rounded-square tools showcase */}
        <Suspense fallback={PAGE_FALLBACK}>
          <FifthPage
            scrollContainerRef={scrollContainerRef}
            isCinemaPlaying={movieStatus === 'playing'}
            resetKey={page5ResetKey}
            onUserInteract={pauseMovieForManualControl}
          />
        </Suspense>

        {/* Page 6 to the right: Certificados & Formação */}
        <Suspense fallback={PAGE_FALLBACK}>
          <SixthPage
            scrollContainerRef={scrollContainerRef}
            coverProgressMV={page7ProgressMV}
            externalPaused={isMoviePaused}
            resetKey={page6ResetKey}
            onUserInteract={pauseMovieForManualControl}
          />
        </Suspense>
      </main>

      {/* Page 7 (Contato): breaks the horizontal axis and rises vertically from bottom to top over Page 6 */}
      <Suspense fallback={null}>
        <SeventhPage
          riseProgressMV={page7ProgressMV}
          onReplayMovie={replayMovie}
          onUserInteract={pauseMovieForManualControl}
        />
      </Suspense>
      </motion.div>

      {/* Razor-thin full-width movie progress hairline at very bottom (GPU scaleX, 0 React re-renders) */}
      <AnimatePresence>
        {showCinemaHud && (
          <motion.div
            key="cinema-progress"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            aria-hidden="true"
            className="pointer-events-none fixed bottom-0 inset-x-0 z-50 h-[2px] bg-[#C8A98E]/15"
          >
            <motion.div
              style={{ scaleX: movieProgressMV }}
              className="h-full w-full origin-left bg-[#C8A98E] will-change-transform"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Discreet page indicator (hidden during cinema chapter transitions; comfortable touch targets on mobile) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: showPageIndicator ? 1 : 0 }}
        transition={{ duration: 0.45, ease: FLUID_EASE }}
        aria-label="Indicador de páginas"
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:bottom-8 md:right-10 z-50 flex items-center gap-0.5 md:gap-2.5 px-2.5 py-1 md:p-0 rounded-full bg-[#1E352F]/85 backdrop-blur-sm border border-[#C8A98E]/25 md:bg-transparent md:backdrop-blur-none md:border-0 ${
          showPageIndicator ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <button
          type="button"
          aria-label="Página anterior"
          disabled={activePage <= 0}
          onClick={() => scrollToPage(Math.max(0, activePage - 1))}
          className="md:hidden w-7 h-7 flex items-center justify-center text-[#C8A98E] disabled:opacity-25 active:text-[#FAF8F5] transition-colors"
        >
          <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5" aria-hidden="true">
            <path d="M10 3.5 5.5 8 10 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {Array.from({ length: totalPages }).map((_, idx) => (
          <button
            key={idx}
            type="button"
            aria-label={`Ir para página ${idx + 1}`}
            onClick={() => scrollToPage(idx)}
            className="flex items-center justify-center py-2.5 px-1 md:p-0 focus:outline-none"
          >
            <span
              className={`block h-1.5 rounded-full transition-all duration-300 ${
                activePage === idx
                  ? 'w-5 md:w-6 bg-[#C8A98E]'
                  : 'w-1.5 bg-[#FAF8F5]/30 hover:bg-[#C8A98E]/75'
              }`}
            />
          </button>
        ))}

        <button
          type="button"
          aria-label="Próxima página"
          disabled={activePage >= totalPages - 1}
          onClick={() => scrollToPage(Math.min(totalPages - 1, activePage + 1))}
          className="md:hidden w-7 h-7 flex items-center justify-center text-[#C8A98E] disabled:opacity-25 active:text-[#FAF8F5] transition-colors"
        >
          <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5" aria-hidden="true">
            <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </motion.div>
    </div>
  );
}
