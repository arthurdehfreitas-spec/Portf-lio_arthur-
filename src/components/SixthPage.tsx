import { memo, useCallback, useEffect, useRef, useState } from 'react';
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
import type { MotionValue } from 'framer-motion';

export interface CertificateItem {
  id: string;
  number: string;
  documentType: string;
  category: string;
  institution: string;
  institutionFull: string;
  leadText: string;
  title: string;
  metaLine: string;
  signerLeft: string;
  signerRight: string;
  sealLabel: string;
  signatureVariant: 0 | 1 | 2;
  description: string;
  status: string;
  /** Optional real image/scan of the certificate (e.g. '/certificates/eletronica.jpg') */
  imageSrc?: string;
}

const FLUID_EASE = [0.22, 1, 0.36, 1] as const;
const AUTO_ADVANCE_MS = 2_800;

export const CERTIFICATES: CertificateItem[] = [
  {
    id: 'ifsp-eletronica',
    number: '01',
    documentType: 'DIPLOMA DE FORMAÇÃO TÉCNICA',
    category: 'Formação Técnica',
    institution: 'IFSP · Câmpus Tupã',
    institutionFull: 'INSTITUTO FEDERAL DE SÃO PAULO · CÂMPUS TUPÃ',
    leadText: 'concluiu o Ensino Médio Integrado ao curso de',
    title: 'TÉCNICO EM ELETRÔNICA',
    metaLine: 'Conclusão: Dezembro de 2025 · Tupã / SP',
    signerLeft: 'Direção Geral · IFSP',
    signerRight: 'Coordenação Técnica',
    sealLabel: 'IFSP',
    signatureVariant: 0,
    description:
      'Ensino Médio Integrado ao Técnico em Eletrônica concluído em dezembro de 2025 pelo Instituto Federal de Educação, Ciência e Tecnologia de São Paulo (IFSP · Tupã).',
    status: 'Conclusão · dezembro de 2025',
  },
  {
    id: 'ifsp-eletrotecnica',
    number: '02',
    documentType: 'DIPLOMA DE FORMAÇÃO TÉCNICA',
    category: 'Formação Técnica',
    institution: 'IFSP · Câmpus Tupã',
    institutionFull: 'INSTITUTO FEDERAL DE SÃO PAULO · CÂMPUS TUPÃ',
    leadText: 'concluiu com aproveitamento a habilitação em',
    title: 'TÉCNICO EM ELETROTÉCNICA',
    metaLine: 'Conclusão: Dezembro de 2025 · Tupã / SP',
    signerLeft: 'Direção Geral · IFSP',
    signerRight: 'Coordenação Técnica',
    sealLabel: 'IFSP',
    signatureVariant: 1,
    description:
      'Formação técnica em Eletrotécnica concluída em dezembro de 2025 pelo Instituto Federal de Educação, Ciência e Tecnologia de São Paulo (IFSP · Tupã).',
    status: 'Conclusão · dezembro de 2025',
  },
  {
    id: 'santander-marketing',
    number: '03',
    documentType: 'CERTIFICADO DE CONCLUSÃO',
    category: 'Programa Avançado',
    institution: 'Santander',
    institutionFull: 'PROGRAMA AVANÇADO SANTANDER',
    leadText: 'concluiu com êxito o curso de',
    title: 'MARKETING DIGITAL',
    metaLine: 'Carga horária: 5 horas · Programa Avançado',
    signerLeft: 'Coordenação Acadêmica',
    signerRight: 'Programa Santander',
    sealLabel: 'SANT.',
    signatureVariant: 2,
    description:
      'Curso de Marketing Digital pelo Programa Avançado Santander, com carga horária de 5 horas, reforçando estratégia, leitura de mercado e presença digital.',
    status: 'Carga horária · 5 horas',
  },
  {
    id: 'santander-branding',
    number: '04',
    documentType: 'CERTIFICADO DE CONCLUSÃO',
    category: 'Programa Avançado',
    institution: 'Santander',
    institutionFull: 'PROGRAMA AVANÇADO SANTANDER',
    leadText: 'concluiu com êxito o curso de',
    title: 'BRANDING',
    metaLine: 'Carga horária: 2 horas · Programa Avançado',
    signerLeft: 'Coordenação Acadêmica',
    signerRight: 'Programa Santander',
    sealLabel: 'SANT.',
    signatureVariant: 0,
    description:
      'Curso de Branding pelo Programa Avançado Santander, com carga horária de 2 horas, voltado à construção, consistência e posicionamento de marca.',
    status: 'Carga horária · 2 horas',
  },
  {
    id: 'santander-empreendedorismo',
    number: '05',
    documentType: 'CERTIFICADO DE CONCLUSÃO',
    category: 'Programa Avançado',
    institution: 'Santander',
    institutionFull: 'PROGRAMA AVANÇADO SANTANDER',
    leadText: 'concluiu com êxito o curso de',
    title: 'EMPREENDEDORISMO DIGITAL',
    metaLine: 'Carga horária: 2 horas · Programa Avançado',
    signerLeft: 'Coordenação Acadêmica',
    signerRight: 'Programa Santander',
    sealLabel: 'SANT.',
    signatureVariant: 1,
    description:
      'Curso de Empreendedorismo Digital pelo Programa Avançado Santander, com carga horária de 2 horas, unindo mentalidade empreendedora e oportunidades no digital.',
    status: 'Carga horária · 2 horas',
  },
  {
    id: 'udemy-gestor-trafego',
    number: '06',
    documentType: 'FORMAÇÃO EM ANDAMENTO',
    category: 'Tráfego Pago',
    institution: 'Udemy',
    institutionFull: 'UDEMY · FORMAÇÃO PROFISSIONAL',
    leadText: 'está cursando a formação prática de',
    title: 'GESTOR DE TRÁFEGO',
    metaLine: 'Em andamento · Carga horária: 26 horas',
    signerLeft: 'Instrutor · Udemy',
    signerRight: 'Em andamento',
    sealLabel: 'UDEMY',
    signatureVariant: 2,
    description:
      'Curso de Gestor de Tráfego pela Udemy, com carga horária de 26 horas (em andamento), aprofundando estruturação, segmentação e otimização de campanhas pagas.',
    status: 'Em andamento · 26 horas',
  },
  {
    id: 'udemy-power-bi',
    number: '07',
    documentType: 'CERTIFICADO DE CONCLUSÃO',
    category: 'Análise de Dados',
    institution: 'Udemy',
    institutionFull: 'UDEMY · ANÁLISE & VISUALIZAÇÃO DE DADOS',
    leadText: 'concluiu com êxito o curso de',
    title: 'POWER BI',
    metaLine: 'Carga horária: 10 horas · Udemy',
    signerLeft: 'Instrutor · Udemy',
    signerRight: 'Certificação Udemy',
    sealLabel: 'BI',
    signatureVariant: 0,
    description:
      'Curso de Power BI pela Udemy, com carga horária de 10 horas, focado na construção de dashboards, organização de métricas e análise visual de resultados.',
    status: 'Carga horária · 10 horas',
  },
  {
    id: 'usp-data-science',
    number: '08',
    documentType: 'CERTIFICADO DE EXTENSÃO',
    category: 'Ciência de Dados',
    institution: 'USP',
    institutionFull: 'UNIVERSIDADE DE SÃO PAULO · USP',
    leadText: 'concluiu com aproveitamento o curso',
    title: 'DATA SCIENCE NA PRÁTICA: FINANÇAS',
    metaLine: 'Análise de Dados & Finanças · USP',
    signerLeft: 'Coordenação · USP',
    signerRight: 'Extensão Acadêmica',
    sealLabel: 'USP',
    signatureVariant: 1,
    description:
      'Curso Data Science na Prática: Finanças pela USP, aplicando pensamento analítico e ciência de dados na leitura de cenários e indicadores financeiros.',
    status: 'Certificado · USP',
  },
  {
    id: 'pacote-office',
    number: '09',
    documentType: 'CERTIFICADO DE CONCLUSÃO',
    category: 'Produtividade',
    institution: 'Formação Complementar',
    institutionFull: 'FORMAÇÃO EM PRODUTIVIDADE DIGITAL',
    leadText: 'concluiu o curso de',
    title: 'PACOTE OFFICE BÁSICO',
    metaLine: 'Documentos · Planilhas · Apresentações',
    signerLeft: 'Coordenação de Curso',
    signerRight: 'Certificação Básica',
    sealLabel: 'OFFICE',
    signatureVariant: 0,
    description:
      'Curso de Pacote Office Básico, consolidando agilidade na criação de planilhas, relatórios, documentos e apresentações profissionais.',
    status: 'Nível básico',
  },
  {
    id: 'eventos-academicos-2025',
    number: '10',
    documentType: 'CERTIFICADO DE PARTICIPAÇÃO',
    category: 'Congressos & Eventos',
    institution: 'UNESP & IFSP',
    institutionFull: 'SIMPEP UNESP BAURU · 5º CONGRESSO IFSP · ROBOMAKERFEST',
    leadText: 'participou e apresentou trabalhos científicos em',
    title: 'CONGRESSOS & EVENTOS 2025',
    metaLine: 'UNESP Bauru · IFSP Tupã · UNESP Tupã · 2025',
    signerLeft: 'Comissão Científica',
    signerRight: 'Organização · 2025',
    sealLabel: '2025',
    signatureVariant: 1,
    description:
      'Apresentação de trabalhos no Simpósio de Engenharia de Produção (SIMPEP · UNESP Bauru) e no 5º Congresso de Ambiente, Trabalho e Educação (IFSP Tupã), além de participação no RoboMakerFest (UNESP Tupã, em 2025).',
    status: 'Participações em 2025',
  },
];

// Natural flowing calligraphic pen-stroke signatures
const SIGNATURE_PATHS_LEFT = [
  'M 4 19 C 11 4, 19 3, 18 15 C 18 20, 26 9, 34 12 C 40 14, 42 18, 52 13 C 62 9, 72 14, 86 10',
  'M 4 17 C 14 5, 22 19, 31 11 C 38 5, 45 18, 56 13 C 66 9, 75 15, 86 9',
  'M 5 18 C 16 9, 24 4, 27 16 C 31 19, 40 8, 49 14 C 58 18, 70 9, 85 11',
];

const SIGNATURE_PATHS_RIGHT = [
  'M 4 16 C 15 6, 23 18, 34 11 C 42 7, 51 17, 62 12 C 72 8, 78 14, 86 10',
  'M 5 18 C 13 4, 22 7, 25 16 C 30 18, 39 10, 48 14 C 59 17, 71 8, 85 11',
  'M 4 16 C 17 10, 25 17, 35 9 C 43 5, 52 17, 63 12 C 73 8, 79 13, 86 9',
];

// 20-point serrated embossed rosette seal path (centered at 28,28)
const SEAL_ROSETTE_PATH = (() => {
  const pts: string[] = [];
  const spikes = 20;
  const cx = 28;
  const cy = 28;
  for (let i = 0; i < spikes * 2; i++) {
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const r = i % 2 === 0 ? 22 : 19.2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `${pts.join(' ')} Z`;
})();

const RealisticCertificateSheet = memo(function RealisticCertificateSheet({
  cert,
  large = false,
}: {
  cert: CertificateItem;
  large?: boolean;
}) {
  if (cert.imageSrc) {
    return (
      <div className="relative w-full h-full bg-[#FAF8F5] overflow-hidden">
        <img
          src={cert.imageSrc}
          alt={cert.title}
          className="w-full h-full object-cover select-none"
          draggable={false}
        />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#FAF8F5] text-[#1E352F] antialiased">
      {/* Crisp double formal diploma frame on freshly pressed warm cream cardstock */}
      <div
        className={`relative w-full h-full flex flex-col justify-between ${
          large ? 'p-2.5 sm:p-5' : 'p-1.5 sm:p-3'
        }`}
      >
        <div
          className={`relative w-full h-full border-[1.5px] border-[#1E352F]/85 flex flex-col justify-between ${
            large ? 'p-1 sm:p-1.5' : 'p-0.5 sm:p-1'
          }`}
        >
          <div
            className={`relative w-full h-full border border-[#C8A98E]/80 flex flex-col justify-between ${
              large ? 'px-4 py-3 sm:px-10 sm:py-8' : 'px-3 py-2 sm:px-7 sm:py-5'
            }`}
          >
            {/* Clean engraved corner ornaments */}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              className={`pointer-events-none absolute top-1 left-1 sm:top-1.5 sm:left-1.5 text-[#C8A98E] ${
                large ? 'w-3.5 h-3.5 sm:w-5 sm:h-5' : 'w-2.5 h-2.5 sm:w-3.5 sm:h-3.5'
              }`}
            >
              <path d="M1 12V1h11M1 6h5V1" stroke="currentColor" strokeWidth="1.25" />
            </svg>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              className={`pointer-events-none absolute top-1 right-1 sm:top-1.5 sm:right-1.5 text-[#C8A98E] ${
                large ? 'w-3.5 h-3.5 sm:w-5 sm:h-5' : 'w-2.5 h-2.5 sm:w-3.5 sm:h-3.5'
              }`}
            >
              <path d="M23 12V1H12M23 6h-5V1" stroke="currentColor" strokeWidth="1.25" />
            </svg>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              className={`pointer-events-none absolute bottom-1 left-1 sm:bottom-1.5 sm:left-1.5 text-[#C8A98E] ${
                large ? 'w-3.5 h-3.5 sm:w-5 sm:h-5' : 'w-2.5 h-2.5 sm:w-3.5 sm:h-3.5'
              }`}
            >
              <path d="M1 12v11h11M1 18h5v5" stroke="currentColor" strokeWidth="1.25" />
            </svg>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              className={`pointer-events-none absolute bottom-1 right-1 sm:bottom-1.5 sm:right-1.5 text-[#C8A98E] ${
                large ? 'w-3.5 h-3.5 sm:w-5 sm:h-5' : 'w-2.5 h-2.5 sm:w-3.5 sm:h-3.5'
              }`}
            >
              <path d="M23 12v11H12M23 18h-5v5" stroke="currentColor" strokeWidth="1.25" />
            </svg>

            {/* Top Institutional Header */}
            <div className="flex flex-col items-center text-center px-2">
              <span
                className={`tracking-[0.16em] sm:tracking-[0.22em] uppercase font-medium text-[#1E352F]/75 leading-tight sm:leading-snug ${
                  large ? 'text-[7.5px] sm:text-[11px]' : 'text-[6.5px] sm:text-[9.5px]'
                }`}
              >
                {cert.institutionFull}
              </span>
              <div
                className={`bg-[#C8A98E] ${
                  large ? 'w-10 sm:w-16 h-px my-1 sm:my-2' : 'w-8 sm:w-12 h-px my-1 sm:my-1.5'
                }`}
              />
              <span
                className={`tracking-[0.18em] sm:tracking-[0.26em] uppercase font-semibold text-[#1E352F] ${
                  large ? 'text-[8px] sm:text-xs' : 'text-[7px] sm:text-[10px]'
                }`}
              >
                {cert.documentType}
              </span>
            </div>

            {/* Center Formal Body: high-contrast, crisp spacing, zero overlapping clutter */}
            <div className="flex flex-col items-center text-center my-auto px-1 sm:px-2">
              <span
                className={`italic font-serif text-[#1E352F]/70 ${
                  large ? 'text-[9.5px] sm:text-sm' : 'text-[8.5px] sm:text-xs'
                }`}
              >
                Certificamos que
              </span>

              <span
                className={`font-serif italic font-semibold tracking-tight text-[#1E352F] leading-snug ${
                  large ? 'text-base sm:text-3xl mt-0.5 sm:mt-1 mb-0.5 sm:mb-1.5' : 'text-[13.5px] sm:text-[1.45rem] mt-0.5 mb-0.5 sm:mb-1'
                }`}
              >
                Arthur Henrique de Freitas Melo
              </span>

              <span
                className={`text-[#1E352F]/75 font-normal ${
                  large ? 'text-[9px] sm:text-[13px] mb-1.5 sm:mb-3' : 'text-[8px] sm:text-[11.5px] mb-1 sm:mb-2'
                }`}
              >
                {cert.leadText}
              </span>

              <span
                className={`font-display tracking-[0.03em] text-[#1E352F] leading-none ${
                  large ? 'text-xl sm:text-[2.75rem]' : 'text-[1.15rem] sm:text-[2.1rem]'
                }`}
              >
                {cert.title}
              </span>

              <span
                className={`text-[#8F6F52] tracking-[0.1em] sm:tracking-[0.14em] uppercase font-medium ${
                  large ? 'text-[7.5px] sm:text-[11px] mt-1.5 sm:mt-3' : 'text-[6.5px] sm:text-[9.5px] mt-1 sm:mt-2'
                }`}
              >
                {cert.metaLine}
              </span>
            </div>

            {/* Bottom Official Signatures & Crisp Embossed Rosette Seal */}
            <div className="grid grid-cols-3 items-end gap-2 sm:gap-3 pt-0.5 sm:pt-1">
              {/* Left Signature */}
              <div className="flex flex-col items-center text-center min-w-0">
                <svg
                  viewBox="0 0 90 24"
                  fill="none"
                  aria-hidden="true"
                  className={`text-[#1E352F]/80 ${large ? 'w-14 h-4 sm:w-24 sm:h-6' : 'w-11 h-3 sm:w-[72px] sm:h-4'}`}
                >
                  <path
                    d={SIGNATURE_PATHS_LEFT[cert.signatureVariant]}
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="w-full max-w-[125px] h-px bg-[#C8A98E] mb-0.5 sm:mb-1" />
                <span
                  className={`tracking-[0.08em] sm:tracking-[0.12em] uppercase text-[#1E352F]/70 truncate max-w-full ${
                    large ? 'text-[6.5px] sm:text-[9px]' : 'text-[5.5px] sm:text-[8px]'
                  }`}
                >
                  {cert.signerLeft}
                </span>
              </div>

              {/* Center Embossed Official Seal with Ribbon Tails */}
              <div className="flex flex-col items-center justify-end">
                <div className={`relative flex items-center justify-center ${large ? 'w-9 h-10 sm:w-14 sm:h-16' : 'w-7 h-8 sm:w-11 sm:h-12'}`}>
                  <svg viewBox="0 0 56 64" fill="none" aria-hidden="true" className="w-full h-full">
                    <path d="M20 42 L15 62 L23 56 L27 62 L28 44 Z" fill="#1E352F" />
                    <path d="M36 42 L41 62 L33 56 L29 62 L28 44 Z" fill="#2A4A41" />
                    <path d={SEAL_ROSETTE_PATH} fill="#1E352F" />
                    <circle cx="28" cy="28" r="15.2" stroke="#C8A98E" strokeWidth="1" strokeDasharray="1.8 1.5" />
                    <circle cx="28" cy="28" r="12.5" stroke="#C8A98E" strokeWidth="0.75" opacity="0.85" />
                    <text
                      x="28"
                      y="30.5"
                      textAnchor="middle"
                      fill="#FAF8F5"
                      fontSize={cert.sealLabel.length > 4 ? '6.2' : '7.8'}
                      fontWeight="700"
                      letterSpacing="0.5"
                    >
                      {cert.sealLabel}
                    </text>
                  </svg>
                </div>
              </div>

              {/* Right Signature */}
              <div className="flex flex-col items-center text-center min-w-0">
                <svg
                  viewBox="0 0 90 24"
                  fill="none"
                  aria-hidden="true"
                  className={`text-[#1E352F]/80 ${large ? 'w-14 h-4 sm:w-24 sm:h-6' : 'w-11 h-3 sm:w-[72px] sm:h-4'}`}
                >
                  <path
                    d={SIGNATURE_PATHS_RIGHT[cert.signatureVariant]}
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="w-full max-w-[125px] h-px bg-[#C8A98E] mb-0.5 sm:mb-1" />
                <span
                  className={`tracking-[0.08em] sm:tracking-[0.12em] uppercase text-[#1E352F]/70 truncate max-w-full ${
                    large ? 'text-[6.5px] sm:text-[9px]' : 'text-[5.5px] sm:text-[8px]'
                  }`}
                >
                  {cert.signerRight}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

interface SixthPageProps {
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  coverProgressMV: MotionValue<number>;
  externalPaused?: boolean;
  resetKey?: number;
  onUserInteract?: () => void;
}

function SixthPage({
  scrollContainerRef,
  coverProgressMV,
  externalPaused = false,
  resetKey = 0,
  onUserInteract,
}: SixthPageProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const isInView = useInView(sectionRef, { amount: 0.25 });
  const isFullyInView = useInView(sectionRef, { amount: 0.45 });
  const reducedMotion = Boolean(useReducedMotion());

  const [activeIndex, setActiveIndex] = useState(0);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [lightboxItem, setLightboxItem] = useState<CertificateItem | null>(null);

  const effectivelyPaused = isHoverPaused || externalPaused || Boolean(lightboxItem);

  useEffect(() => {
    if (isFullyInView || resetKey > 0) {
      setActiveIndex(0);
    }
  }, [isFullyInView, resetKey]);

  // Auto-cycle deck every 3.8s (6 x 3.8s = 22.8s in Cinema Mode)
  useEffect(() => {
    if (!isFullyInView || effectivelyPaused) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % CERTIFICATES.length);
    }, AUTO_ADVANCE_MS);

    return () => window.clearInterval(timer);
  }, [isFullyInView, effectivelyPaused, activeIndex]);

  // Close lightbox with Escape
  useEffect(() => {
    if (!lightboxItem) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxItem]);

  // Subtle 3D tilt on the certificate deck following cursor
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const tiltRotateY = useSpring(rawTiltX, { stiffness: 110, damping: 20 });
  const tiltRotateX = useSpring(rawTiltY, { stiffness: 110, damping: 20 });

  const handleDeckMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    rawTiltX.set(nx * 3.5);
    rawTiltY.set(-ny * 2.8);
  };

  const handleDeckMouseLeave = () => {
    rawTiltX.set(0);
    rawTiltY.set(0);
    setIsHoverPaused(false);
  };

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + CERTIFICATES.length) % CERTIFICATES.length);
    onUserInteract?.();
  }, [onUserInteract]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % CERTIFICATES.length);
    onUserInteract?.();
  }, [onUserInteract]);

  const { scrollXProgress } = useScroll({
    container: scrollContainerRef,
    axis: 'x',
  });

  const smoothProgress = useSpring(scrollXProgress, {
    stiffness: 95,
    damping: 24,
    restDelta: 0.0005,
  });

  // Across 6 horizontal pages (0.8 = Page 5, 1.0 = Page 6)
  const contentOpacity = useTransform(smoothProgress, [0.79, 0.96, 1.0], [0.18, 1, 1]);
  const contentX = useTransform(smoothProgress, [0.8, 1.0], [44, 0]);

  // Subtle depth recede as Page 7 (Contato) rises vertically over Page 6
  const coverScale = useTransform(coverProgressMV, [0, 1], [1, 0.93]);
  const coverOpacity = useTransform(coverProgressMV, [0, 0.85, 1], [1, 0.28, 0.14]);
  const coverY = useTransform(coverProgressMV, [0, 1], [0, -40]);

  const activeItem = CERTIFICATES[activeIndex] ?? CERTIFICATES[0];

  // Ordered stack relative to activeIndex (0 = front diploma sheet, 1..2 = stacked sheets behind)
  const stackedCards = CERTIFICATES.map((cert, idx) => {
    const offset = (idx - activeIndex + CERTIFICATES.length) % CERTIFICATES.length;
    return { cert, idx, offset };
  }).sort((a, b) => b.offset - a.offset);

  return (
    <section
      ref={sectionRef}
      id="certificates"
      aria-label="Sexta página — Certificados e Formação"
      className="relative h-[100dvh] w-screen min-w-[100vw] shrink-0 overflow-hidden bg-[#1E352F] flex items-center justify-center px-5 sm:px-10 md:px-14 lg:px-20 pt-3 pb-16 md:pt-0 md:pb-12"
    >
      {/* Recedes smoothly into depth as Page 7 (Contato) rises vertically from the bottom */}
      <motion.div
        style={{ scale: coverScale, opacity: coverOpacity, y: coverY }}
        className="w-full flex items-center justify-center origin-center will-change-transform"
      >
        <motion.div
          style={{ opacity: contentOpacity, x: contentX }}
          className="relative z-10 w-full max-w-6xl flex flex-col gap-4 sm:gap-8 md:gap-10 will-change-transform"
        >
          {/* Top minimal header */}
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="text-[10px] sm:text-[11px] tracking-[0.28em] uppercase text-[#C8A98E]">
                Formação &amp; Credenciais
              </span>
              <div className="overflow-hidden mt-1 sm:mt-1.5">
                <motion.h2
                  initial={{ y: '100%', opacity: 0 }}
                  animate={isInView ? { y: '0%', opacity: 1 } : { y: '100%', opacity: 0 }}
                  transition={{ duration: 0.8, ease: FLUID_EASE }}
                  className="font-display text-2xl sm:text-4xl md:text-5xl tracking-tight text-[#FAF8F5] leading-none"
                >
                  CERTIFICADOS
                </motion.h2>
              </div>
            </div>

            <span className="inline-block text-[10px] tracking-[0.26em] uppercase tabular-nums text-[#C8A98E]/80">
              {activeItem.number} / {String(CERTIFICATES.length).padStart(2, '0')}
            </span>
          </div>

          {/* Main 2-column Certificate Showcase: crisp stacked paper diplomas (left) + clean dossier (right) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-8 md:gap-10 lg:gap-14 items-center">
            {/* Left column: Sculptural stacked matte-ivory certificate sheets */}
            <div
              className="md:col-span-7 lg:col-span-7 flex flex-col items-center justify-center pt-5 sm:pt-6 md:pt-7 pr-3 sm:pr-0"
              style={{ perspective: 1400 }}
              onMouseEnter={() => setIsHoverPaused(true)}
              onMouseMove={handleDeckMouseMove}
              onMouseLeave={handleDeckMouseLeave}
            >
              <motion.div
                style={{
                  rotateY: reducedMotion ? 0 : tiltRotateY,
                  rotateX: reducedMotion ? 0 : tiltRotateX,
                  transformStyle: 'preserve-3d',
                }}
                className="relative w-full max-w-[330px] sm:max-w-[540px] aspect-[1.36/1]"
              >
                {stackedCards.map(({ cert, idx, offset }) => {
                  const isFront = offset === 0;
                  const isVisibleLayer = offset <= 2;
                  const yShift = offset === 0 ? 0 : offset === 1 ? -16 : offset === 2 ? -30 : -40;
                  const xShift = offset === 0 ? 0 : offset === 1 ? 10 : offset === 2 ? 20 : 26;
                  const scaleVal = offset === 0 ? 1 : offset === 1 ? 0.945 : offset === 2 ? 0.89 : 0.85;
                  const opacityVal = offset === 0 ? 1 : offset === 1 ? 0.56 : offset === 2 ? 0.28 : 0;
                  const rotateVal = offset === 0 ? 0 : offset === 1 ? 1.4 : offset === 2 ? 2.7 : 3.4;

                  return (
                    <motion.button
                      key={cert.id}
                      type="button"
                      aria-label={
                        isFront
                          ? `Ampliar certificado: ${cert.title}`
                          : `Selecionar certificado: ${cert.title}`
                      }
                      onClick={() => {
                        onUserInteract?.();
                        if (isFront) {
                          setLightboxItem(cert);
                        } else {
                          setActiveIndex(idx);
                        }
                      }}
                      initial={false}
                      animate={{
                        x: xShift,
                        y: yShift,
                        scale: scaleVal,
                        rotate: rotateVal,
                        opacity: opacityVal,
                        zIndex: CERTIFICATES.length - offset,
                      }}
                      transition={{
                        duration: 0.65,
                        ease: FLUID_EASE,
                      }}
                      className={`group absolute inset-0 w-full h-full rounded-[5px] overflow-hidden text-left shadow-[0_20px_44px_rgba(0,0,0,0.65)] ring-1 ring-black/25 focus:outline-none ${
                        isFront ? 'cursor-pointer' : 'cursor-pointer'
                      } ${isVisibleLayer ? 'pointer-events-auto' : 'pointer-events-none'}`}
                    >
                      <RealisticCertificateSheet cert={cert} />

                      {/* Subtle hover zoom cue on the active front diploma */}
                      {isFront && (
                        <div className="pointer-events-none absolute inset-0 bg-black/0 group-hover:bg-black/[0.06] transition-colors duration-300 flex items-end justify-end p-3">
                          <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 px-2.5 py-1 rounded-full bg-[#1E352F]/90 text-[#FAF8F5] border border-[#C8A98E]/40 text-[9px] tracking-[0.22em] uppercase">
                            Ampliar ↗
                          </span>
                        </div>
                      )}
                    </motion.button>
                  );
                })}
              </motion.div>
            </div>

            {/* Right column: Clean synced editorial dossier + tactile deck controls */}
            <div
              className="md:col-span-5 lg:col-span-5 flex flex-col justify-center md:pl-2"
              onMouseEnter={() => setIsHoverPaused(true)}
              onMouseLeave={() => setIsHoverPaused(false)}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeItem.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.48, ease: FLUID_EASE }}
                  className="flex flex-col items-start"
                >
                  <span className="text-[10px] sm:text-[11px] tracking-[0.24em] sm:tracking-[0.26em] uppercase text-[#C8A98E]">
                    {activeItem.category} · {activeItem.institution}
                  </span>

                  <h3 className="mt-1.5 sm:mt-3 font-display text-2xl sm:text-4xl lg:text-5xl tracking-tight text-[#FAF8F5] leading-[0.95]">
                    {activeItem.title}
                  </h3>

                  <div className="w-8 h-px bg-[#C8A98E]/55 my-3 sm:my-5" />

                  <p className="text-xs sm:text-sm text-[#FAF8F5]/75 font-light leading-relaxed max-w-md min-h-[3.25rem] sm:min-h-[4.25rem]">
                    {activeItem.description}
                  </p>
                </motion.div>
              </AnimatePresence>

              {/* Deck navigation controls + synchronized slim progress bars */}
              <div className="mt-4 sm:mt-8 flex items-center gap-3 sm:gap-4 max-w-md">
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Certificado anterior"
                    className="w-9 h-9 rounded-full border border-[#C8A98E]/35 hover:border-[#C8A98E] text-[#C8A98E] hover:text-[#FAF8F5] flex items-center justify-center transition-colors duration-300"
                  >
                    <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5" aria-hidden="true">
                      <path
                        d="M10 3.5 5.5 8 10 12.5"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Próximo certificado"
                    className="w-9 h-9 rounded-full border border-[#C8A98E]/35 hover:border-[#C8A98E] text-[#C8A98E] hover:text-[#FAF8F5] flex items-center justify-center transition-colors duration-300"
                  >
                    <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5" aria-hidden="true">
                      <path
                        d="M6 3.5 10.5 8 6 12.5"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>

                {/* Interactive slim segment bars with live auto-advance fill */}
                <div className="flex-1 flex items-center gap-1.5" role="tablist" aria-label="Selecionar certificado">
                  {CERTIFICATES.map((cert, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={cert.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Certificado ${cert.number} — ${cert.title}`}
                        onClick={() => {
                          setActiveIndex(idx);
                          onUserInteract?.();
                        }}
                        className="relative flex-1 h-5 flex items-center focus:outline-none group"
                      >
                        <span className="relative block w-full h-[2px] rounded-full bg-[#C8A98E]/20 group-hover:bg-[#C8A98E]/45 overflow-hidden transition-colors">
                          {isActive && (
                            <motion.span
                              key={`cert-bar-${cert.id}-${activeIndex}-${resetKey}-${effectivelyPaused ? 'p' : 'r'}`}
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{
                                duration: effectivelyPaused ? 0.35 : AUTO_ADVANCE_MS / 1000,
                                ease: effectivelyPaused ? FLUID_EASE : 'linear',
                              }}
                              className="absolute inset-0 bg-[#C8A98E] origin-left"
                            />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Clean minimalist fullscreen certificate lightbox showing the full realistic diploma sheet */}
      <AnimatePresence>
        {lightboxItem && (
          <motion.div
            role="dialog"
            aria-modal="true"
            data-touch-ignore="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: FLUID_EASE }}
            onClick={() => setLightboxItem(null)}
            className="fixed inset-0 z-50 bg-[#1E352F]/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-10"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.4, ease: FLUID_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl flex flex-col items-center"
            >
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Fechar visualização"
                className="self-end mb-3 w-8 h-8 rounded-full border border-[#C8A98E]/40 hover:border-[#C8A98E] text-[#C8A98E] hover:text-[#FAF8F5] flex items-center justify-center text-xs transition-colors"
              >
                ✕
              </button>

              <div className="w-full aspect-[1.36/1] rounded-[6px] overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.8)]">
                <RealisticCertificateSheet cert={lightboxItem} large />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default memo(SixthPage);
