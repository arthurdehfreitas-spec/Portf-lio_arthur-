import { memo } from 'react';
import type { RefObject } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import ArthurBioReel from './ArthurBioReel';

interface SecondPageProps {
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  paused?: boolean;
  resetKey?: number;
}

function SecondPage({
  scrollContainerRef,
  paused = false,
  resetKey = 0,
}: SecondPageProps) {
  const { scrollXProgress } = useScroll({
    container: scrollContainerRef,
    axis: 'x',
  });

  const smoothProgress = useSpring(scrollXProgress, {
    stiffness: 95,
    damping: 24,
    restDelta: 0.0005,
  });

  // Across 6 horizontal pages (0 = Hero, 0.2 = Page 2, 0.4 = Page 3, ... 1.0 = Page 6):
  // Grows smoothly from smaller (0.62) as you exit Hero up to full expanded size (1.0) on Page 2
  const scale = useTransform(smoothProgress, [0, 0.19, 0.22, 0.42], [0.62, 1, 1, 0.86]);
  const opacity = useTransform(smoothProgress, [0, 0.12, 0.2, 0.4], [0.45, 0.95, 1, 0.75]);
  const xOffset = useTransform(smoothProgress, [0, 0.2, 0.4], [48, 0, -24]);

  return (
    <section
      id="about"
      aria-label="Segunda página"
      className="relative h-[100dvh] w-screen shrink-0 overflow-hidden flex items-center justify-center md:justify-start px-5 sm:px-10 md:px-16 lg:px-20 pb-14 md:pb-0"
    >
      <motion.div
        style={{ scale, opacity, x: xOffset }}
        className="w-full flex justify-center md:justify-start origin-center md:origin-left will-change-transform"
      >
        <ArthurBioReel paused={paused} resetKey={resetKey} />
      </motion.div>
    </section>
  );
}

export default memo(SecondPage);
