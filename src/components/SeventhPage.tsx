import { memo, useState } from 'react';
import { motion, useMotionValueEvent, useTransform } from 'framer-motion';
import type { MotionValue } from 'framer-motion';

export interface ContactChannel {
  id: string;
  number: string;
  label: string;
  value: string;
  href?: string;
  copyable?: boolean;
}

export const CONTACT_CHANNELS: ContactChannel[] = [
  {
    id: 'whatsapp',
    number: '01',
    label: 'WhatsApp',
    value: '(14) 99895-0174',
    href: 'https://wa.me/5514998950174',
  },
  {
    id: 'email',
    number: '02',
    label: 'E-mail',
    value: 'arthurdehfreitas@gmail.com',
    href: 'mailto:arthurdehfreitas@gmail.com',
    copyable: true,
  },
  {
    id: 'instagram',
    number: '03',
    label: 'Instagram',
    value: '@arthurhfreitasmelo',
    href: 'https://www.instagram.com/arthurhfreitasmelo/',
  },
  {
    id: 'linkedin',
    number: '04',
    label: 'LinkedIn',
    value: 'linkedin.com/in/arthur-melo-987874398',
    href: 'https://www.linkedin.com/in/arthur-melo-987874398',
  },
];

interface SeventhPageProps {
  /** 0 = tucked cleanly below viewport, 1 = risen vertically into full frame */
  riseProgressMV: MotionValue<number>;
  onReplayMovie?: () => void;
  onUserInteract?: () => void;
}

function SeventhPage({
  riseProgressMV,
  onReplayMovie,
  onUserInteract,
}: SeventhPageProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(() => riseProgressMV.get() > 0.02);

  useMotionValueEvent(riseProgressMV, 'change', (latest) => {
    const nextVisible = latest > 0.02;
    setIsVisible((prev) => (prev === nextVisible ? prev : nextVisible));
  });

  // Vertical stage elevation: breaks the horizontal axis and rises smoothly from bottom to top
  const sheetY = useTransform(riseProgressMV, [0, 1], ['100%', '0%']);
  const topHairlineOpacity = useTransform(riseProgressMV, [0, 0.1, 0.88, 1], [0, 0.24, 0.16, 0]);
  const leftColumnY = useTransform(riseProgressMV, [0.12, 1], [48, 0]);
  const leftColumnOpacity = useTransform(riseProgressMV, [0.15, 0.78, 1], [0, 0.94, 1]);
  const rightColumnY = useTransform(riseProgressMV, [0.18, 1], [68, 0]);
  const rightColumnOpacity = useTransform(riseProgressMV, [0.22, 0.84, 1], [0, 0.92, 1]);

  const handleCopy = (channel: ContactChannel) => {
    if (!channel.href || !channel.copyable) return;
    navigator.clipboard?.writeText(channel.value).catch(() => {});
    setCopiedId(channel.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === channel.id ? null : prev));
    }, 2000);
  };

  return (
    <motion.section
      id="contact"
      aria-label="Sétima página — Contato"
      aria-hidden={!isVisible}
      style={{ y: sheetY }}
      className={`fixed inset-0 z-20 h-[100dvh] w-screen overflow-hidden bg-[#1E352F] flex items-center justify-center px-5 sm:px-10 md:px-14 lg:px-20 pb-20 md:pb-14 will-change-transform ${
        isVisible ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      {/* Crisp subtle architectural top edge hairline while rising over Page 6 */}
      <motion.div
        aria-hidden="true"
        style={{ opacity: topHairlineOpacity }}
        className="pointer-events-none absolute top-0 inset-x-0 h-px bg-[#C8A98E]"
      />

      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 md:gap-12 lg:gap-16 items-center">
        {/* Left column: minimalist closing statement */}
        <motion.div
          style={{ y: leftColumnY, opacity: leftColumnOpacity }}
          className="md:col-span-5 flex flex-col items-start will-change-transform"
        >
          <span className="text-[10px] sm:text-[11px] tracking-[0.28em] uppercase text-[#C8A98E]">
            Contato
          </span>
          <div className="w-6 h-px bg-[#C8A98E]/55 mt-2 mb-3.5 sm:mb-5 md:mb-6" />

          <h2 className="font-display text-[clamp(2.65rem,6.8vw,6.2rem)] leading-[0.9] tracking-tight text-[#FAF8F5]">
            VAMOS
            <br />
            <span className="text-[#C8A98E]">CONVERSAR.</span>
          </h2>

          <p className="mt-3 sm:mt-4 md:mt-5 text-xs sm:text-sm text-[#FAF8F5]/65 font-light leading-relaxed max-w-xs">
            Arthur · Marketing e Design · Tupã, SP
          </p>

          {onReplayMovie && (
            <button
              type="button"
              onClick={onReplayMovie}
              className="group mt-5 sm:mt-7 md:mt-9 inline-flex items-center gap-3 text-[10px] sm:text-[11px] tracking-[0.24em] uppercase text-[#C8A98E]/85 hover:text-[#FAF8F5] transition-colors duration-300"
            >
              <span className="w-8 h-8 rounded-full border border-[#C8A98E]/40 group-hover:border-[#C8A98E] text-[#C8A98E] flex items-center justify-center transition-colors duration-300">
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  className="w-3.5 h-3.5 transition-transform duration-500 group-hover:-rotate-90"
                  aria-hidden="true"
                >
                  <path
                    d="M3.2 8a4.8 4.8 0 1 1 1.4 3.4M3.2 11.4V8h3.4"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span>Assistir novamente</span>
            </button>
          )}
        </motion.div>

        {/* Right column: editorial contact channel list */}
        <motion.div
          style={{ y: rightColumnY, opacity: rightColumnOpacity }}
          className="md:col-span-7 flex flex-col will-change-transform"
          onClick={() => onUserInteract?.()}
        >
          <div className="border-b border-[#C8A98E]/20">
          {CONTACT_CHANNELS.map((channel) => {
            const isLinked = Boolean(channel.href);
            const rowContent = (
              <div className="group flex items-center justify-between gap-3 sm:gap-4 py-3 sm:py-4 md:py-5 border-t border-[#C8A98E]/20 last:border-b transition-colors">
                <div className="flex items-baseline gap-2.5 sm:gap-4 shrink-0">
                  <span className="text-[10px] sm:text-[11px] tracking-[0.2em] tabular-nums text-[#C8A98E]/65 group-hover:text-[#C8A98E] transition-colors duration-300">
                    {channel.number}
                  </span>
                  <span className="font-display text-xl sm:text-3xl md:text-[2.1rem] leading-none tracking-tight text-[#FAF8F5]/85 group-hover:text-[#FAF8F5] group-hover:translate-x-1 transition-all duration-300">
                    {channel.label}
                  </span>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  <span
                    className={`text-[11px] sm:text-xs tracking-[0.04em] sm:tracking-[0.06em] truncate transition-colors duration-300 ${
                      isLinked
                        ? 'text-[#C8A98E]/85 group-hover:text-[#FAF8F5]'
                        : 'text-[#FAF8F5]/35 group-hover:text-[#C8A98E]'
                    }`}
                  >
                    {copiedId === channel.id ? 'Copiado!' : channel.value}
                  </span>

                  <span
                    aria-hidden="true"
                    className="text-xs text-[#C8A98E]/70 group-hover:text-[#C8A98E] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-300 shrink-0"
                  >
                    ↗
                  </span>
                </div>
              </div>
            );

            if (isLinked && channel.href) {
              return (
                <a
                  key={channel.id}
                  href={channel.href}
                  target={channel.href.startsWith('http') ? '_blank' : undefined}
                  rel={channel.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  onClick={() => handleCopy(channel)}
                  className="block border-t border-[#C8A98E]/20 last:border-b focus:outline-none [&>div]:border-0"
                >
                  {rowContent}
                </a>
              );
            }

            return (
              <div
                key={channel.id}
                className="border-t border-[#C8A98E]/20 [&>div]:border-0 cursor-default"
              >
                {rowContent}
              </div>
            );
          })}
          </div>

          <p className="mt-4 text-[10px] tracking-[0.2em] uppercase text-[#C8A98E]/55">
            Disponível para novos projetos e oportunidades
          </p>
        </motion.div>
      </div>
    </motion.section>
  );
}

export default memo(SeventhPage);
