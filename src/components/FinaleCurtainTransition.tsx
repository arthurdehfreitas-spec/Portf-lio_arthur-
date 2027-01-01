import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { cinemaAudio } from '../utils/cinemaAudio';

const FLUID_EASE = [0.22, 1, 0.36, 1] as const;
const COMMIT_THRESHOLD = 0.62;
const HOLD_DURATION_MS = 950;
const TRACK_PADDING_PX = 6;
const HANDLE_SIZE_PX = 42;

// Cloth geometry resolution: 96 curved strips x 16 vertical segments per side -> ultra-smooth 60fps velvet
const STRIP_COLS = 96;
const VERT_STEPS = 16;
const PLEATS_PER_HALF = 7.5;

function createVelvetGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const tile = document.createElement('canvas');
  tile.width = 96;
  tile.height = 96;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  const img = tctx.createImageData(tile.width, tile.height);
  const data = img.data;
  // Fine brushed vertical velvet weave micro-grain
  for (let y = 0; y < tile.height; y++) {
    for (let x = 0; x < tile.width; x++) {
      const idx = (y * tile.width + x) * 4;
      const verticalWeave = Math.sin(x * 1.57) * 10;
      const noise = (Math.random() - 0.5) * 48 + verticalWeave;
      const v = Math.max(0, Math.min(255, Math.round(128 + noise)));
      data[idx] = v;
      data[idx + 1] = v;
      data[idx + 2] = Math.min(255, v + 3);
      data[idx + 3] = 20; // subtle tactile weave
    }
  }
  tctx.putImageData(img, 0, 0);
  return ctx.createPattern(tile, 'repeat');
}

interface FinaleCurtainTransitionProps {
  /** 'closed' = interactive curtains awaiting user drag/hold; 'opening' = sweeping wide open into Contato */
  stage: 'closed' | 'opening';
  onCommitOpen: () => void;
  onOpenComplete: () => void;
}

export default function FinaleCurtainTransition({
  stage,
  onCommitOpen,
  onOpenComplete,
}: FinaleCurtainTransitionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const committedRef = useRef(false);
  const lastChimeStepRef = useRef(-1);
  const holdRafRef = useRef<number | null>(null);
  const stageRef = useRef(stage);
  const pointerStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startProgress: number;
    moved: boolean;
    holdStartTime: number;
  } | null>(null);

  // Subtle ambient cursor ripple on the velvet cloth
  const hoverCursorRef = useRef<{ x: number; y: number; vx: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    vx: 0,
    active: false,
  });

  const [isInteracting, setIsInteracting] = useState(false);
  const [nudgeHint, setNudgeHint] = useState(false);

  // Raw interactive progress 0 (fully closed) -> 1 (fully parted)
  const rawProgress = useMotionValue(0);
  const smoothProgress = useSpring(rawProgress, {
    stiffness: 185,
    damping: 26,
    mass: 1.05,
  });

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  // Center UI fades smoothly away as the heavy velvet curtains begin parting
  const uiOpacity = useTransform(smoothProgress, [0, 0.36, 0.68], [1, 0.78, 0]);
  const uiScale = useTransform(smoothProgress, [0, 0.72], [1, 0.95]);
  const trackLabelOpacity = useTransform(smoothProgress, [0, 0.25], [1, 0]);

  const [maxTravelPx, setMaxTravelPx] = useState(220);
  const handleX = useTransform(smoothProgress, [0, 1], [0, maxTravelPx]);
  const trackFillWidth = useTransform(smoothProgress, (p) => `${Math.max(0, Math.min(100, p * 100))}%`);

  useEffect(() => {
    const updateTrackMetrics = () => {
      const el = trackRef.current;
      if (!el) return;
      const w = el.getBoundingClientRect().width;
      setMaxTravelPx(Math.max(120, w - HANDLE_SIZE_PX - TRACK_PADDING_PX * 2));
    };
    updateTrackMetrics();
    window.addEventListener('resize', updateTrackMetrics);
    return () => window.removeEventListener('resize', updateTrackMetrics);
  }, []);

  // 60fps Realistic Black Cinema Velvet Curtain Renderer (sculpted folds, Fresnel sheen, S-curve drape, cloth inertia)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const grainPattern = createVelvetGrainPattern(ctx);

    // Secondary damped cloth-swing physics for authentic heavy velvet weight & inertia
    let prevProgress = smoothProgress.get();
    let clothSwing = 0;
    let clothSwingVel = 0;
    let smoothCursorRipple = 0;
    let lastTime = performance.now();

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    // Evaluates sculptural 3D velvet fold height z in [0, 1] and smooth surface slope dz in [-1, 1]
    const evaluateFold = (
      u: number,
      v: number,
      t: number,
      seed: number,
      compressFactor: number,
      sideSign: -1 | 1,
    ) => {
      // Organic non-uniform pleat spacing (real draped fabric never has mathematically rigid spacing)
      const uWarped =
        u +
        0.016 * Math.sin(u * Math.PI * 4.5 + seed) +
        0.009 * Math.cos(u * Math.PI * 2.8 - seed * 0.7) +
        Math.sin(t * 0.72 - v * 2.3 + u * 5.0 * sideSign) * 0.0045 * v;

      // Subtle increase in fold frequency & depth as curtain gathers into the wings
      const freq = PLEATS_PER_HALF * (1 + compressFactor * 0.14);
      const theta = uWarped * Math.PI * 2 * freq + seed;

      // Broad sculptural crests and deep tucked valleys (real heavy theater velvet cross-section)
      const rawCos = Math.cos(theta);
      const baseZ = Math.pow(0.5 + 0.5 * rawCos, 0.78);
      const variation = 0.84 + 0.16 * Math.sin(u * Math.PI * 3.4 + seed * 1.3);
      const subFold = 0.065 * Math.cos(theta * 2 + 0.55) * (0.4 + 0.6 * v);

      const z = Math.max(0, Math.min(1.15, (baseZ * variation + subFold) * (1 + compressFactor * 0.18)));

      // Smooth analytical normal slope (-1 on receding slope, 0 at crest/valley, +1 on advancing slope)
      const dz =
        (-Math.sin(theta) * variation - 0.12 * Math.sin(theta * 2 + 0.55)) *
        (1 + compressFactor * 0.2);

      return { z, dz };
    };

    const drawCurtainHalf = (
      side: 'left' | 'right',
      p: number,
      t: number,
      swing: number,
      cursorRipple: number,
    ) => {
      const isLeft = side === 'left';
      const sideSign: -1 | 1 = isLeft ? -1 : 1;
      const seed = isLeft ? 0.55 : 2.35;
      const halfW = width * 0.5;

      // Extra slight overlap at p=0 so center seam is completely opaque & natural
      const overlapPx = 3 * (1 - Math.min(1, p * 8));
      const clampedP = Math.max(0, Math.min(1.06, p));

      // Non-linear opening: curtains compress their pleats AND travel off into the wings
      const easeOpen = clampedP * clampedP * (3 - 2 * Math.min(1, clampedP));
      const travelFraction = easeOpen * 1.07; // sweeps cleanly off-screen at p = 1
      const compressFactor = Math.sin(Math.min(1, clampedP) * Math.PI * 0.85);

      // Compute inner-edge horizontal x(v) with theatrical curved S-drape + cloth weight inertia
      const innerEdgeX = (v: number) => {
        const openArcEnv = Math.sin(Math.min(1, clampedP) * Math.PI);
        // Real theater curtain swoop: upper-mid section leads in a graceful arc while heavy bottom hem trails
        const drapeArc =
          (Math.sin(Math.pow(v, 0.82) * Math.PI) * 0.175 + (1 - v) * 0.075) * openArcEnv;
        // Heavy lower hem lags softly with physical swing inertia
        const inertiaLag = swing * (0.25 + 0.75 * v * v) * halfW * 0.24;
        // Subtle organic breeze on the free inner hem
        const hemBreeze =
          Math.sin(t * 1.05 - v * 2.8 + (isLeft ? 0 : 1.7)) * (2.4 + 6.5 * openArcEnv) * v;
        // Mouse breeze nudge near center
        const mouseNudge = cursorRipple * (1 - clampedP) * Math.sin(v * Math.PI) * 7.5 * sideSign;

        const openOffset = (travelFraction + drapeArc) * halfW;
        if (isLeft) {
          return halfW + overlapPx - openOffset + inertiaLag + hemBreeze + mouseNudge;
        }
        return halfW - overlapPx + openOffset - inertiaLag + hemBreeze + mouseNudge;
      };

      // Outer anchored edge sweeps gradually into the wings as curtain fully opens
      const outerEdgeX = (v: number) => {
        const wingRetreat = Math.max(0, easeOpen - 0.18) * 1.28 * halfW;
        const slightFlare = v * 10 * (1 - clampedP);
        return isLeft ? -28 - wingRetreat - slightFlare : width + 28 + wingRetreat + slightFlare;
      };

      // 1) Soft realistic drop shadow cast by the inner velvet edge onto the Contato page beneath
      if (clampedP > 0.005 && clampedP < 1.02) {
        const shadowSpread = 34 + 30 * Math.sin(Math.min(1, clampedP) * Math.PI);
        ctx.save();
        ctx.beginPath();
        for (let j = 0; j <= VERT_STEPS; j++) {
          const v = j / VERT_STEPS;
          const x = innerEdgeX(v);
          const y = v * (height + 16) - 4;
          if (j === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        for (let j = VERT_STEPS; j >= 0; j--) {
          const v = j / VERT_STEPS;
          const x = innerEdgeX(v) + (isLeft ? shadowSpread : -shadowSpread);
          const y = v * (height + 16) - 4;
          ctx.lineTo(x, y);
        }
        ctx.closePath();

        const midInner = innerEdgeX(0.5);
        const sGrad = ctx.createLinearGradient(
          midInner,
          0,
          midInner + (isLeft ? shadowSpread : -shadowSpread),
          0,
        );
        const shadowAlpha = 0.68 * (1 - clampedP * 0.55);
        sGrad.addColorStop(0, `rgba(0, 0, 0, ${shadowAlpha})`);
        sGrad.addColorStop(0.55, `rgba(0, 0, 0, ${shadowAlpha * 0.35})`);
        sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = sGrad;
        ctx.fill();
        ctx.restore();
      }

      // Precompute curved grid points for the 72 vertical velvet strips (fast + zero cracks)
      const cols = STRIP_COLS;
      const rows = VERT_STEPS;
      const xs = new Float32Array((cols + 1) * (rows + 1));
      const ys = new Float32Array((cols + 1) * (rows + 1));
      const zMid = new Float32Array(cols);
      const dzMid = new Float32Array(cols);

      for (let i = 0; i <= cols; i++) {
        const u = i / cols;
        // Pleats compress slightly more densely toward the gathered outer wing when opening
        const uGath = Math.pow(u, 1 - 0.16 * compressFactor);

        for (let j = 0; j <= rows; j++) {
          const v = j / rows;
          const xOut = outerEdgeX(v);
          const xIn = innerEdgeX(v);

          const { z, dz } = evaluateFold(u, v, t, seed, compressFactor, sideSign);
          if (j === Math.floor(rows * 0.45) && i < cols) {
            zMid[i] = z;
            dzMid[i] = dz;
          }

          // Subtle 3D foreshortening & organic fold ripple along x
          const foldOffset = Math.sin(u * Math.PI) * (z - 0.5) * 7.5 * sideSign;
          const x = xOut + (xIn - xOut) * uGath + foldOffset;

          // Perspective-scalloped bottom hem: forward crests dip slightly lower, deep valleys tuck higher
          const hemScallop = v > 0.85 ? (z - 0.45) * 9.5 * ((v - 0.85) / 0.15) : 0;
          const y = v * (height + 12) - 4 + hemScallop;

          const idx = i * (rows + 1) + j;
          xs[idx] = x;
          ys[idx] = y;
        }
      }

      // 2) Render each sculpted velvet strip with symmetrical center-stage lighting + silky velvet specular sheen
      for (let i = 0; i < cols; i++) {
        const u = (i + 0.5) / cols;
        const z = zMid[i];
        const dz = dzMid[i];

        // Smooth cylindrical surface normal oriented symmetrically toward center stage
        const nx = Math.tanh(-dz * 0.95);
        const nz = Math.sqrt(Math.max(0.08, 1 - nx * nx));

        // Overhead center-stage key light + softer opposite-slope fill light for unmistakable 3D fold volume
        const keyLight = Math.max(0, nx * 0.46 + nz * 0.84);
        const fillLight = Math.max(0, -nx * 0.46 + nz * 0.44) * 0.32;

        // Silky anisotropic velvet specular ridge + grazing Fresnel sheen on curved fold shoulders
        const velvetSpec = Math.pow(keyLight, 4.2) * 22 * Math.min(1, z);
        const fresnel = Math.pow(1 - nz, 1.4) * (0.28 + 0.72 * z) * 28;

        // Deep dark crevices in fold valleys (z -> 0), rich sculptural velvet on raised crests (z -> 1)
        const valleyAO = 0.12 + Math.pow(Math.min(1, z), 1.18) * 0.88;
        // Gentle overhead stage spotlight focus brighter toward center stage
        const stageFocus = 0.78 + 0.44 * Math.exp(-Math.pow((1 - u) * 1.45, 2));

        // Deep forest-emerald velvet palette harmonizing with #1E352F: #091310 crevices -> #2F534A silky lit crests
        const rawIntensity = (keyLight * 34 + fillLight * 18 + velvetSpec + fresnel) * valleyAO * stageFocus;
        const lumTop = Math.min(78, Math.max(8, Math.round(8 + rawIntensity * 1.15)));
        const lumMid = Math.min(62, Math.max(6, Math.round(6 + rawIntensity * 0.92)));
        const lumBot = Math.min(36, Math.max(4, Math.round(4 + rawIntensity * 0.52)));

        const toForest = (l: number) =>
          `rgb(${Math.round(l * 0.58)}, ${Math.min(255, Math.round(l * 1.02))}, ${Math.min(255, Math.round(l * 0.9))})`;

        const stripGrad = ctx.createLinearGradient(0, 0, 0, height);
        stripGrad.addColorStop(0, toForest(lumTop * 0.45));
        stripGrad.addColorStop(0.17, toForest(lumTop));
        stripGrad.addColorStop(0.56, toForest(lumMid));
        stripGrad.addColorStop(1, toForest(lumBot));

        ctx.beginPath();
        const baseA = i * (rows + 1);
        const baseB = (i + 1) * (rows + 1);
        // Expand seam overlap by 0.85px so strips lock together with zero hairline gaps
        const seamPad = isLeft ? 0.85 : -0.85;

        ctx.moveTo(xs[baseA], ys[baseA]);
        for (let j = 1; j <= rows; j++) {
          ctx.lineTo(xs[baseA + j], ys[baseA + j]);
        }
        for (let j = rows; j >= 0; j--) {
          ctx.lineTo(xs[baseB + j] + seamPad, ys[baseB + j]);
        }
        ctx.closePath();
        ctx.fillStyle = stripGrad;
        ctx.fill();
      }

      // 3) Clip to exact curtain silhouette for woven velvet grain, top header shadow, and soft hem rim
      ctx.save();
      ctx.beginPath();
      const firstCol = 0;
      const lastCol = cols * (rows + 1);
      ctx.moveTo(xs[firstCol], ys[firstCol]);
      for (let j = 1; j <= rows; j++) {
        ctx.lineTo(xs[firstCol + j], ys[firstCol + j]);
      }
      for (let i = 1; i <= cols; i++) {
        ctx.lineTo(xs[i * (rows + 1) + rows], ys[i * (rows + 1) + rows]);
      }
      for (let j = rows - 1; j >= 0; j--) {
        ctx.lineTo(xs[lastCol + j], ys[lastCol + j]);
      }
      ctx.closePath();
      ctx.clip();

      // Tactile woven velvet micro-grain moving gently with the curtain
      if (grainPattern) {
        ctx.save();
        ctx.translate(innerEdgeX(0.5) - halfW, 0);
        ctx.fillStyle = grainPattern;
        ctx.fillRect(-width, 0, width * 3, height + 20);
        ctx.restore();
      }

      // Subtle overhead pelmet / cinema rail shadow under the 42px widescreen bar
      const pelmetGrad = ctx.createLinearGradient(0, 36, 0, 145);
      pelmetGrad.addColorStop(0, 'rgba(0, 0, 0, 0.84)');
      pelmetGrad.addColorStop(0.45, 'rgba(0, 0, 0, 0.28)');
      pelmetGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = pelmetGrad;
      ctx.fillRect(0, 0, width, 145);

      // Subtle gathered header pinch-pleat shadows right beneath the top cinema rail
      for (let i = 1; i < cols - 1; i++) {
        if (zMid[i] < 0.26 && zMid[i] <= zMid[i - 1] && zMid[i] <= zMid[i + 1]) {
          const px = xs[i * (rows + 1) + 1];
          const pinchGrad = ctx.createLinearGradient(px, 36, px, 165);
          pinchGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
          pinchGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = pinchGrad;
          ctx.beginPath();
          ctx.moveTo(px - 10, 36);
          ctx.lineTo(px + 10, 36);
          ctx.lineTo(px + 2, 165);
          ctx.lineTo(px - 2, 165);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Soft bottom floor ambient shadow
      const floorGrad = ctx.createLinearGradient(0, height - 110, 0, height);
      floorGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      floorGrad.addColorStop(1, 'rgba(0, 0, 0, 0.58)');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, height - 110, width, 120);

      // Soft center overlap shadow when closed (real overlapping black velvet fold, zero artificial white line)
      if (clampedP < 0.12 && !isLeft) {
        const seamFade = 1 - clampedP / 0.12;
        const seamGrad = ctx.createLinearGradient(halfW - 2, 0, halfW + 24, 0);
        seamGrad.addColorStop(0, `rgba(0, 0, 0, ${0.72 * seamFade})`);
        seamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = seamGrad;
        ctx.fillRect(halfW - 2, 0, 28, height);
      }

      // Delicate velvet grazing edge highlight along the inner curved hem (natural fabric fold)
      ctx.beginPath();
      for (let j = 0; j <= rows; j++) {
        const x = xs[lastCol + j] + (isLeft ? -2.5 : 2.5);
        const y = ys[lastCol + j];
        if (j === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Deep dark hem edge right at the fabric seam so the two curtains meet with rich depth
      ctx.beginPath();
      for (let j = 0; j <= rows; j++) {
        const x = xs[lastCol + j];
        const y = ys[lastCol + j];
        if (j === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.88)';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      ctx.restore();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = now / 1000;

      const p = smoothProgress.get();
      const dp = (p - prevProgress) / dt;
      prevProgress = p;

      // Damped harmonic cloth pendulum: makes lower folds lag when dragged and swing softly when released
      const targetSwing = Math.max(-1.2, Math.min(1.2, dp * 0.24));
      const stiffness = 24;
      const damping = 5.4;
      const accel = (targetSwing - clothSwing) * stiffness - clothSwingVel * damping;
      clothSwingVel += accel * dt;
      clothSwing += clothSwingVel * dt;

      // Smooth cursor ripple decay
      const hc = hoverCursorRef.current;
      const targetRipple = hc.active ? Math.max(-1, Math.min(1, hc.vx * 0.08)) : 0;
      smoothCursorRipple += (targetRipple - smoothCursorRipple) * Math.min(1, dt * 6);
      hc.vx *= 0.88;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      drawCurtainHalf('left', p, t, clothSwing, smoothCursorRipple);
      drawCurtainHalf('right', p, t, clothSwing, smoothCursorRipple);

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [smoothProgress]);

  const stopHoldLoop = useCallback(() => {
    if (holdRafRef.current !== null) {
      window.cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
  }, []);

  const triggerChimeForProgress = useCallback((p: number) => {
    const step = p >= 0.72 ? 2 : p >= 0.44 ? 1 : p >= 0.18 ? 0 : -1;
    if (step > lastChimeStepRef.current) {
      lastChimeStepRef.current = step;
      cinemaAudio.playCurtainProgressNote(step);
    } else if (step < lastChimeStepRef.current) {
      lastChimeStepRef.current = step;
    }
  }, []);

  const commitOpen = useCallback(() => {
    if (committedRef.current) return;
    committedRef.current = true;
    stopHoldLoop();
    pointerStateRef.current = null;
    setIsInteracting(false);
    rawProgress.set(1.04);
    onCommitOpen();
  }, [onCommitOpen, rawProgress, stopHoldLoop]);

  // When parent switches stage to 'opening', drive curtains smoothly all the way off-screen and notify completion
  useEffect(() => {
    if (stage !== 'opening') return;
    committedRef.current = true;
    stopHoldLoop();
    rawProgress.set(1.04);

    const doneTimer = window.setTimeout(() => {
      onOpenComplete();
    }, 1250);

    return () => window.clearTimeout(doneTimer);
  }, [onOpenComplete, rawProgress, stage, stopHoldLoop]);

  // Keyboard accessibility: Enter or Space smoothly draws the curtains open
  useEffect(() => {
    if (stage !== 'closed') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        commitOpen();
      }
    };
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [commitOpen, stage]);

  useEffect(() => {
    return () => stopHoldLoop();
  }, [stopHoldLoop]);

  const handleStageMouseMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (stageRef.current !== 'closed') return;
    const nx = e.clientX / Math.max(1, window.innerWidth);
    const ny = e.clientY / Math.max(1, window.innerHeight);
    const prev = hoverCursorRef.current;
    hoverCursorRef.current = {
      x: nx,
      y: ny,
      vx: (nx - prev.x) * 40,
      active: true,
    };
  };

  const handleStageMouseLeave = () => {
    hoverCursorRef.current.active = false;
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (stage !== 'closed' || committedRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const startProgress = rawProgress.get();
    pointerStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startProgress,
      moved: false,
      holdStartTime: performance.now(),
    };
    setIsInteracting(true);
    setNudgeHint(false);

    // Hold-to-open loop: holding still smoothly parts the heavy curtains 0 -> 1 over HOLD_DURATION_MS
    stopHoldLoop();
    const tickHold = (now: number) => {
      const state = pointerStateRef.current;
      if (!state || !state.active || committedRef.current) return;

      if (!state.moved) {
        const elapsed = now - state.holdStartTime;
        if (elapsed > 110) {
          const holdP = Math.min(1, state.startProgress + (elapsed - 110) / HOLD_DURATION_MS);
          rawProgress.set(holdP);
          triggerChimeForProgress(holdP);
          if (holdP >= 0.995) {
            commitOpen();
            return;
          }
        }
      }

      holdRafRef.current = window.requestAnimationFrame(tickHold);
    };

    holdRafRef.current = window.requestAnimationFrame(tickHold);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const state = pointerStateRef.current;
    if (!state || !state.active || state.pointerId !== e.pointerId || committedRef.current) return;

    const deltaX = e.clientX - state.startX;
    if (Math.abs(deltaX) > 6) {
      state.moved = true;
    }

    if (state.moved) {
      const nextP = Math.max(0, Math.min(1, state.startProgress + deltaX / maxTravelPx));
      rawProgress.set(nextP);
      triggerChimeForProgress(nextP);

      if (nextP >= 0.94) {
        commitOpen();
      }
    }
  };

  const handlePointerUpOrCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    const state = pointerStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;

    stopHoldLoop();
    pointerStateRef.current = null;
    setIsInteracting(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (committedRef.current) return;

    const currentP = rawProgress.get();
    if (currentP >= COMMIT_THRESHOLD) {
      commitOpen();
    } else {
      rawProgress.set(0);
      lastChimeStepRef.current = -1;
      if (currentP < 0.08) {
        setNudgeHint(true);
        window.setTimeout(() => setNudgeHint(false), 1200);
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.78, ease: [0.4, 0, 0.2, 1] }}
      onPointerMove={handleStageMouseMove}
      onPointerLeave={handleStageMouseLeave}
      className={`fixed inset-0 z-[35] overflow-hidden select-none ${
        stage === 'opening' ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
      aria-label="Cenário interativo de encerramento — arraste ou segure para abrir a cortina do contato"
    >
      {/* Procedural 60fps sculptural black velvet cinema curtain */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 block w-full h-full"
      />

      {/* Centered minimalist interactive prompt + tactile drag/hold curtain slider */}
      <motion.div
        style={{ opacity: uiOpacity, scale: uiScale }}
        className="relative z-10 h-full w-full flex flex-col items-center justify-center text-center px-6 will-change-transform"
      >
        <motion.span
          initial={{ opacity: 0, y: 10, letterSpacing: '0.5em' }}
          animate={{ opacity: 1, y: 0, letterSpacing: '0.38em' }}
          transition={{ duration: 0.8, delay: 0.45, ease: FLUID_EASE }}
          className="text-[10px] sm:text-[11px] uppercase text-[#C8A98E] mb-3"
        >
          CENA FINAL · 06
        </motion.span>

        <motion.h2
          initial={{ opacity: 0, y: 16, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.85, delay: 0.56, ease: FLUID_EASE }}
          className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl tracking-tight text-[#FAF8F5] leading-none"
        >
          CONTATO
        </motion.h2>

        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.85, delay: 0.68, ease: FLUID_EASE }}
          className="w-10 h-px bg-[#C8A98E]/65 my-5 origin-center"
        />

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.76, ease: FLUID_EASE }}
          className="text-xs sm:text-sm text-[#FAF8F5]/75 font-light tracking-[0.04em] max-w-xs mb-8 sm:mb-10"
        >
          Agora a última cena é sua — abra a cortina para conversar comigo.
        </motion.p>

        {/* Tactile Drag-or-Hold Cinema Curtain Track */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.88, ease: FLUID_EASE }}
          className="flex flex-col items-center"
        >
          <div
            ref={trackRef}
            role="slider"
            tabIndex={0}
            aria-label="Arraste para a direita ou segure para abrir a cortina do contato"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={0}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            className={`relative w-[276px] sm:w-[324px] h-[54px] rounded-full border bg-[#162823]/85 backdrop-blur-sm touch-none cursor-grab active:cursor-grabbing overflow-hidden transition-colors duration-300 ${
              isInteracting
                ? 'border-[#C8A98E]'
                : nudgeHint
                  ? 'border-[#C8A98E]/80'
                  : 'border-[#C8A98E]/40 hover:border-[#C8A98E]/75'
            }`}
          >
            {/* Subtle warm champagne progress trail behind the handle */}
            <motion.div
              aria-hidden="true"
              style={{ width: trackFillWidth }}
              className="pointer-events-none absolute inset-y-0 left-0 bg-[#C8A98E]/[0.18]"
            />

            {/* Centered instruction text that fades out smoothly as you drag/hold */}
            <motion.div
              style={{ opacity: trackLabelOpacity }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center pl-9 pr-4"
            >
              <span className="text-[10px] sm:text-[11px] tracking-[0.26em] uppercase text-[#C8A98E]">
                {nudgeHint ? 'Arraste → ou segure' : 'Arraste ou segure'}
              </span>
            </motion.div>

            {/* Tactile warm ivory handle */}
            <motion.div
              style={{
                x: handleX,
                width: HANDLE_SIZE_PX,
                height: HANDLE_SIZE_PX,
                left: TRACK_PADDING_PX,
                top: TRACK_PADDING_PX - 1,
              }}
              animate={{ scale: isInteracting ? 1.07 : nudgeHint ? 1.05 : 1 }}
              transition={{ duration: 0.25, ease: FLUID_EASE }}
              className="pointer-events-none absolute rounded-full bg-[#FAF8F5] text-[#1E352F] flex items-center justify-center will-change-transform"
            >
              <motion.svg
                viewBox="0 0 16 16"
                fill="none"
                animate={nudgeHint ? { x: [0, 4, 0] } : { x: 0 }}
                transition={{ duration: 0.6, ease: FLUID_EASE }}
                className="w-3.5 h-3.5"
                aria-hidden="true"
              >
                <path
                  d="M3.5 8h9m0 0-3.25-3.25M12.5 8l-3.25 3.25"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </motion.svg>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
