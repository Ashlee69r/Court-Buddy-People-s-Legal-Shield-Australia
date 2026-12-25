import {
  KeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  Compass,
  Crosshair,
  Eye,
  MapPin,
  Move,
  RotateCcw,
  ShieldAlert,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CaseProfile, LitigantRole } from '../types/legal';

interface CourtroomLayoutSectionProps {
  profile: CaseProfile;
}

type GazeScenarioId =
  | 'submissions'
  | 'listening'
  | 'questioning'
  | 'witness-box'
  | 'entering';

type SeatZoneId =
  | 'bench'
  | 'witness'
  | 'associate'
  | 'recorder'
  | 'applicant'
  | 'respondent'
  | 'gallery'
  | 'entrance';

interface GazeScenario {
  id: GazeScenarioId;
  tabLabel: string;
  heading: string;
  whereYouAre: string;
  primaryGazeLabel: string;
  avoidGazeLabel: string;
  postureNote: string;
  rules: string[];
  getOriginZone: (isApplicant: boolean) => SeatZoneId;
  getPrimaryTarget: (isApplicant: boolean) => SeatZoneId;
  getSecondaryTarget?: (isApplicant: boolean) => {
    zone: SeatZoneId;
    label: string;
    tone: 'listen' | 'avoid';
  };
}

interface Point {
  x: number;
  y: number;
}

interface ZoneRect {
  x: number;
  y: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

const GAZE_SCENARIOS: GazeScenario[] = [
  {
    id: 'submissions',
    tabLabel: 'Making Submissions',
    heading: 'Addressing the Bench from the Bar Table',
    whereYouAre: 'Standing (in courts) or seated upright (in tribunals) at your side of the Bar Table behind the desk microphone.',
    primaryGazeLabel: 'Judge / Magistrate on the Bench',
    avoidGazeLabel: 'Opposing counsel or the opposing party across the Bar Table',
    postureNote:
      'Keep your shoulders squared toward the Bench. Glance down briefly at your Oral Outline or tabbed Court Book to cite page numbers, then lift your eyes back to the Judge while speaking.',
    rules: [
      'Direct every argument, objection, and request through the Bench ("Your Honour, the Respondent submits...").',
      'Watch the Judge’s pen or keyboard—pause briefly whenever they take notes so your key dates are accurately recorded.',
      'Never turn sideways to argue directly with opposing counsel, even if they shake their head or interrupt.',
    ],
    getOriginZone: (isApplicant) => (isApplicant ? 'applicant' : 'respondent'),
    getPrimaryTarget: () => 'bench',
    getSecondaryTarget: (isApplicant) => ({
      zone: isApplicant ? 'respondent' : 'applicant',
      label: 'Do not argue across table',
      tone: 'avoid',
    }),
  },
  {
    id: 'listening',
    tabLabel: 'Other Side Speaking',
    heading: 'Composure While Opposing Counsel Addresses the Court',
    whereYouAre: 'Seated quietly at your side of the Bar Table with your notepad and pen ready.',
    primaryGazeLabel: 'The Bench & your notepad (neutral focus)',
    avoidGazeLabel: 'Staring at opposing counsel, sighing, or shaking your head',
    postureNote:
      'Remain seated and still while the other side speaks. Judges closely observe courtroom composure; quiet note-taking shows discipline and credibility.',
    rules: [
      'Write down factual errors or exhibit numbers to answer when your turn arrives instead of interrupting.',
      'Keep your gaze resting calmly toward the Bench or down on your notes—never glare across the Bar Table.',
      'If you must raise a formal objection, stand cleanly, look straight at the Judge, and wait to be acknowledged.',
    ],
    getOriginZone: (isApplicant) => (isApplicant ? 'applicant' : 'respondent'),
    getPrimaryTarget: () => 'bench',
    getSecondaryTarget: (isApplicant) => ({
      zone: isApplicant ? 'respondent' : 'applicant',
      label: 'Avoid reacting to opponent',
      tone: 'avoid',
    }),
  },
  {
    id: 'questioning',
    tabLabel: 'Questioning Witness',
    heading: 'Asking Questions from the Bar Table',
    whereYouAre: 'Standing at your side of the Bar Table behind the lectern microphone.',
    primaryGazeLabel: 'The Witness in the Witness Stand',
    avoidGazeLabel: 'Turning your back to the Judge or pacing away from the microphone',
    postureNote:
      'Angle your head toward the Witness Stand so the witness clearly hears each question, while keeping your torso partially open to the Bench and microphone.',
    rules: [
      'Ask short, single-fact questions and wait for the witness to finish answering before asking the next.',
      'Check the Bench briefly between topics to make sure the Judge has finished noting the witness’s answer.',
      'To show a witness a document, ask the Judge for leave first and pass the copy via the Associate / Court Officer.',
    ],
    getOriginZone: (isApplicant) => (isApplicant ? 'applicant' : 'respondent'),
    getPrimaryTarget: () => 'witness',
    getSecondaryTarget: () => ({
      zone: 'bench',
      label: 'Seek leave from Bench',
      tone: 'listen',
    }),
  },
  {
    id: 'witness-box',
    tabLabel: 'In Witness Stand',
    heading: 'Giving Sworn or Affirmed Evidence',
    whereYouAre: 'Seated or standing inside the Witness Stand beside the Bench after taking the oath or affirmation.',
    primaryGazeLabel: 'Judge / Magistrate (when delivering your answer)',
    avoidGazeLabel: 'Locking eyes with cross-examining counsel during tense questions',
    postureNote:
      'Listen attentively while opposing counsel asks a question from the Bar Table, then turn your head and direct your spoken answer clearly to the Judge.',
    rules: [
      'Directing answers to the Judge naturally slows your pace, reduces stress, and helps the decision-maker hear you clearly.',
      'Answer only the question asked; if you do not know or cannot recall a detail, say so plainly.',
      'If anyone stands to object, stop speaking immediately and look toward the Judge for a direction.',
    ],
    getOriginZone: () => 'witness',
    getPrimaryTarget: () => 'bench',
    getSecondaryTarget: (isApplicant) => ({
      zone: isApplicant ? 'respondent' : 'applicant',
      label: 'Listen to question',
      tone: 'listen',
    }),
  },
  {
    id: 'entering',
    tabLabel: 'Entering & Waiting',
    heading: 'Arriving, Bowing & Waiting in the Public Gallery',
    whereYouAre: 'Pausing inside the Public Entrance doorway, then sitting behind the Bar Rail in the Public Gallery.',
    primaryGazeLabel: 'Coat of Arms / Judge’s Bench (when entering & seated)',
    avoidGazeLabel: 'Crossing the Bar Rail before your matter is called',
    postureNote:
      'Pause just inside the doorway, look forward toward the Coat of Arms and Bench, give a brief respectful nod of the head, and take an aisle seat in the Public Gallery.',
    rules: [
      'Check in quietly with the Court Officer near the front before sitting in the Public Gallery.',
      'Do not walk past the wooden Bar Rail to the Bar Table until your case name or file number is called.',
      'Switch mobile phones completely off and keep folders ready on your lap so you can step forward smoothly.',
    ],
    getOriginZone: () => 'gallery',
    getPrimaryTarget: () => 'bench',
    getSecondaryTarget: () => ({
      zone: 'entrance',
      label: 'Pause & bow at doorway',
      tone: 'listen',
    }),
  },
];

const SEAT_INFO: Record<
  SeatZoneId,
  { label: string; occupant: string; gazeNote: string }
> = {
  bench: {
    label: 'Judge / Magistrate (The Bench)',
    occupant: 'Presiding Judicial Officer (or Tribunal Member)',
    gazeNote: 'Primary focal point of the courtroom. Direct all submissions and witness answers here.',
  },
  witness: {
    label: 'Witness Stand',
    occupant: 'Witnesses giving sworn or affirmed oral evidence',
    gazeNote: 'Listen to questions from the Bar Table, then turn to direct answers to the Bench.',
  },
  associate: {
    label: 'Associate / Bench Clerk',
    occupant: 'Court Officer managing the list, recording & exhibits',
    gazeNote: 'Check in here before the hearing and pass all tendered documents through this desk.',
  },
  recorder: {
    label: 'Court Recorder / Jury Box',
    occupant: 'Audio transcription officer (or Jury in jury trials)',
    gazeNote: 'Speak clearly toward your Bar Table microphone so the official transcript is accurate.',
  },
  applicant: {
    label: 'Bar Table — Left (Applicant / Plaintiff)',
    occupant: 'Applicant, Plaintiff, or their Legal Counsel',
    gazeNote: 'Conventional left side facing the Bench. Face forward toward the Judge when speaking.',
  },
  respondent: {
    label: 'Bar Table — Right (Respondent / Defendant)',
    occupant: 'Respondent, Defendant, or their Legal Counsel',
    gazeNote: 'Conventional right side facing the Bench. Address the Judge, never across the table.',
  },
  gallery: {
    label: 'Public Gallery (Behind Bar Rail)',
    occupant: 'Waiting litigants, support persons, family & observers',
    gazeNote: 'Wait quietly facing forward until your matter is announced by the Associate.',
  },
  entrance: {
    label: 'Public Entrance Doors',
    occupant: 'Main courtroom entry from the courthouse foyer',
    gazeNote: 'Pause just inside the doorway and incline your head toward the Bench when entering or leaving.',
  },
};

function computeEdgePoint(from: ZoneRect, to: ZoneRect, inset = 4): Point {
  const dx = to.cx - from.cx;
  const dy = to.cy - from.cy;
  if (dx === 0 && dy === 0) return { x: from.cx, y: from.cy };

  const halfW = Math.max(1, from.width / 2 - inset);
  const halfH = Math.max(1, from.height / 2 - inset);
  const scaleX = dx !== 0 ? Math.abs(halfW / dx) : Number.POSITIVE_INFINITY;
  const scaleY = dy !== 0 ? Math.abs(halfH / dy) : Number.POSITIVE_INFINITY;
  const t = Math.min(scaleX, scaleY);

  return {
    x: from.cx + dx * t,
    y: from.cy + dy * t,
  };
}

function buildGazeConePoints(origin: Point, target: Point, halfAngleDeg = 13): string {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 10) return '';
  const angle = Math.atan2(dy, dx);
  const spread = (halfAngleDeg * Math.PI) / 180;
  const coneLen = Math.min(dist * 0.88, dist - 6);
  const leftX = origin.x + Math.cos(angle - spread) * coneLen;
  const leftY = origin.y + Math.sin(angle - spread) * coneLen;
  const rightX = origin.x + Math.cos(angle + spread) * coneLen;
  const rightY = origin.y + Math.sin(angle + spread) * coneLen;
  return `${origin.x},${origin.y} ${leftX},${leftY} ${rightX},${rightY}`;
}

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 2.25;
const ZOOM_STEP = 0.25;
const DRAG_THRESHOLD_PX = 5;

function clampZoom(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, rounded));
}

export function CourtroomLayoutSection({ profile }: CourtroomLayoutSectionProps) {
  const [scenarioId, setScenarioId] = useState<GazeScenarioId>('submissions');
  const [previewRole, setPreviewRole] = useState<LitigantRole>(profile.litigantRole);
  const [inspectedZone, setInspectedZone] = useState<SeatZoneId | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  // Sync preview role if user changes their profile role in Case Intake
  useEffect(() => {
    setPreviewRole(profile.litigantRole);
  }, [profile.litigantRole]);

  const isApplicant = previewRole === 'Applicant / Plaintiff';
  const scenario =
    GAZE_SCENARIOS.find((s) => s.id === scenarioId) ?? GAZE_SCENARIOS[0];

  const originZone = scenario.getOriginZone(isApplicant);
  const primaryTargetZone = scenario.getPrimaryTarget(isApplicant);
  const secondaryCue = scenario.getSecondaryTarget?.(isApplicant) ?? null;

  // Refs for measuring exact CSS Grid cell rectangles so SVG sightlines align pixel-perfectly
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const zoneRefs = useRef<Record<SeatZoneId, HTMLButtonElement | null>>({
    bench: null,
    witness: null,
    associate: null,
    recorder: null,
    applicant: null,
    respondent: null,
    gallery: null,
    entrance: null,
  });

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
    moved: boolean;
  } | null>(null);
  const suppressNextClickRef = useRef(false);

  const [svgSize, setSvgSize] = useState({ width: 0, height: 0 });
  const [zoneRects, setZoneRects] = useState<Partial<Record<SeatZoneId, ZoneRect>>>({});

  const clampPanForZoom = useCallback((nextX: number, nextY: number, targetZoom: number): Point => {
    if (targetZoom <= 1) return { x: 0, y: 0 };
    const viewport = viewportRef.current;
    const vw = viewport ? viewport.clientWidth : 640;
    const vh = viewport ? viewport.clientHeight : 520;
    const maxPanX = Math.max(40, ((targetZoom - 1) * vw) / 2 + 48);
    const maxPanY = Math.max(40, ((targetZoom - 1) * vh) / 2 + 48);
    return {
      x: Math.min(maxPanX, Math.max(-maxPanX, nextX)),
      y: Math.min(maxPanY, Math.max(-maxPanY, nextY)),
    };
  }, []);

  const applyZoom = useCallback(
    (updater: number | ((prev: number) => number)) => {
      setZoom((prev) => {
        const nextZoom = clampZoom(typeof updater === 'function' ? updater(prev) : updater);
        setPan((prevPan) => clampPanForZoom(prevPan.x, prevPan.y, nextZoom));
        return nextZoom;
      });
    },
    [clampPanForZoom]
  );

  const handleResetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const handleFocusActiveSeat = useCallback(() => {
    const targetRect = zoneRects[originZone];
    const container = gridContainerRef.current;
    if (!targetRect || !container || container.offsetWidth === 0 || container.offsetHeight === 0) {
      applyZoom(1.5);
      return;
    }
    const targetZoom = 1.5;
    const centerX = container.offsetWidth / 2;
    const centerY = container.offsetHeight / 2;
    const desiredX = (centerX - targetRect.cx) * targetZoom;
    const desiredY = (centerY - targetRect.cy) * targetZoom;
    setZoom(targetZoom);
    setPan(clampPanForZoom(desiredX, desiredY, targetZoom));
  }, [originZone, zoneRects, applyZoom, clampPanForZoom]);

  const measureZones = useCallback(() => {
    const container = gridContainerRef.current;
    if (!container) return;
    const unscaledWidth = container.offsetWidth;
    const unscaledHeight = container.offsetHeight;
    if (unscaledWidth === 0 || unscaledHeight === 0) return;

    const containerBox = container.getBoundingClientRect();
    const scaleX = containerBox.width / unscaledWidth || 1;
    const scaleY = containerBox.height / unscaledHeight || 1;
    const nextRects: Partial<Record<SeatZoneId, ZoneRect>> = {};

    (Object.keys(zoneRefs.current) as SeatZoneId[]).forEach((key) => {
      const el = zoneRefs.current[key];
      if (!el) return;
      const box = el.getBoundingClientRect();
      const x = (box.left - containerBox.left) / scaleX;
      const y = (box.top - containerBox.top) / scaleY;
      const width = box.width / scaleX;
      const height = box.height / scaleY;
      nextRects[key] = {
        x,
        y,
        width,
        height,
        cx: x + width / 2,
        cy: y + height / 2,
      };
    });

    setSvgSize({ width: unscaledWidth, height: unscaledHeight });
    setZoneRects(nextRects);
  }, []);

  useLayoutEffect(() => {
    measureZones();
    const container = gridContainerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      measureZones();
    });
    observer.observe(container);
    window.addEventListener('resize', measureZones);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measureZones);
    };
  }, [measureZones, scenarioId, previewRole]);

  // Ctrl / Cmd + wheel zoom inside the courtroom viewport without hijacking normal page scroll
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
      applyZoom((prev) => prev + delta);
    };

    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      viewport.removeEventListener('wheel', handleWheel);
    };
  }, [applyZoom]);

  // Global pointer move / up listeners during active drag-to-pan
  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag || !drag.active || e.pointerId !== drag.pointerId) return;

      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
        drag.moved = true;
        setIsDragging(true);
      }

      if (drag.moved) {
        setPan(clampPanForZoom(drag.originPanX + dx, drag.originPanY + dy, zoom));
      }
    };

    const handleWindowPointerUp = (e: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      if (drag.moved) {
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 0);
      }
      dragStateRef.current = null;
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', handleWindowPointerUp);
    window.addEventListener('pointercancel', handleWindowPointerUp);
    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerUp);
      window.removeEventListener('pointercancel', handleWindowPointerUp);
    };
  }, [zoom, clampPanForZoom]);

  const handleViewportPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || zoom <= 1) return;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originPanX: pan.x,
      originPanY: pan.y,
      moved: false,
    };
  };

  const handleViewportClickCapture = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (suppressNextClickRef.current) {
      e.stopPropagation();
      e.preventDefault();
      suppressNextClickRef.current = false;
    }
  };

  const handleViewportKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      applyZoom((prev) => prev + ZOOM_STEP);
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      applyZoom((prev) => prev - ZOOM_STEP);
    } else if (e.key === '0') {
      e.preventDefault();
      handleResetView();
    } else if (zoom > 1) {
      const step = 36;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPan((prev) => clampPanForZoom(prev.x + step, prev.y, zoom));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPan((prev) => clampPanForZoom(prev.x - step, prev.y, zoom));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setPan((prev) => clampPanForZoom(prev.x, prev.y + step, zoom));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setPan((prev) => clampPanForZoom(prev.x, prev.y - step, zoom));
      }
    }
  };

  const isTransformed = zoom !== 1 || pan.x !== 0 || pan.y !== 0;

  const setZoneRef = (id: SeatZoneId) => (el: HTMLButtonElement | null) => {
    zoneRefs.current[id] = el;
  };

  const originRect = zoneRects[originZone];
  const targetRect = zoneRects[primaryTargetZone];
  const secondaryRect = secondaryCue ? zoneRects[secondaryCue.zone] : undefined;

  const primaryStart =
    originRect && targetRect ? computeEdgePoint(originRect, targetRect, 4) : null;
  const primaryEnd =
    originRect && targetRect ? computeEdgePoint(targetRect, originRect, 6) : null;
  const primaryConePoints =
    primaryStart && primaryEnd ? buildGazeConePoints(primaryStart, primaryEnd, 14) : '';

  const secondaryStart =
    originRect && secondaryRect ? computeEdgePoint(originRect, secondaryRect, 4) : null;
  const secondaryEnd =
    originRect && secondaryRect ? computeEdgePoint(secondaryRect, originRect, 6) : null;

  const getCellState = (zoneId: SeatZoneId) => {
    const isOrigin = zoneId === originZone;
    const isTarget = zoneId === primaryTargetZone;
    const isSecondaryAvoid =
      secondaryCue?.tone === 'avoid' && secondaryCue.zone === zoneId;
    const isSecondaryListen =
      secondaryCue?.tone === 'listen' && secondaryCue.zone === zoneId;
    const isInspected = inspectedZone === zoneId;

    if (isOrigin) {
      return {
        container:
          'bg-blue-900 text-white border-blue-950 shadow-xs ring-2 ring-blue-900/20',
        kicker: 'text-blue-200',
        title: 'text-white',
        sub: 'text-blue-100',
        roleCue: 'YOUR POSITION',
      };
    }

    if (isTarget) {
      return {
        container:
          'bg-amber-50/90 text-slate-900 border-amber-500 ring-2 ring-amber-400/30',
        kicker: 'text-amber-800',
        title: 'text-slate-950',
        sub: 'text-amber-900/90',
        roleCue: 'DIRECT GAZE HERE',
      };
    }

    if (isSecondaryAvoid) {
      return {
        container:
          'bg-red-50/60 text-slate-900 border-red-300 border-dashed',
        kicker: 'text-red-700',
        title: 'text-slate-900',
        sub: 'text-slate-600',
        roleCue: 'AVOID DIRECT ARGUMENTS',
      };
    }

    if (isSecondaryListen) {
      return {
        container: 'bg-slate-100 text-slate-900 border-slate-400',
        kicker: 'text-slate-600',
        title: 'text-slate-900',
        sub: 'text-slate-600',
        roleCue: secondaryCue?.label.toUpperCase() ?? 'SECONDARY CUE',
      };
    }

    return {
      container: isInspected
        ? 'bg-slate-100 text-slate-900 border-slate-400'
        : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300',
      kicker: 'text-slate-500',
      title: 'text-slate-800',
      sub: 'text-slate-500',
      roleCue: null,
    };
  };

  const benchState = getCellState('bench');
  const witnessState = getCellState('witness');
  const associateState = getCellState('associate');
  const recorderState = getCellState('recorder');
  const applicantState = getCellState('applicant');
  const respondentState = getCellState('respondent');
  const galleryState = getCellState('gallery');
  const entranceState = getCellState('entrance');

  return (
    <section
      aria-labelledby="courtroom-layout-heading"
      className="space-y-5 print-avoid-break print-section-break"
    >
      {/* Section Header + Role Switcher */}
      <div className="border-b border-slate-200 pb-3.5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Visual Seating &amp; Sightline Guide · Australian Courtroom Orientation
          </p>
          <h2 id="courtroom-layout-heading" className="text-xl font-semibold text-slate-900">
            Courtroom Layout — Where to Sit &amp; Direct Your Gaze
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Select a hearing moment below to see your exact seating bay in a standard Australian
            courtroom grid and the directional sightline showing where to focus your gaze.
          </p>
        </div>

        {/* Role Perspective Switcher */}
        <div className="no-print flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0">
          <span className="text-xs text-slate-500">Perspective:</span>
          <div
            role="group"
            aria-label="Preview seating perspective by party role"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md"
          >
            {(['Applicant / Plaintiff', 'Respondent / Defendant'] as const).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setPreviewRole(role)}
                aria-pressed={previewRole === role}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  previewRole === role
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {role === 'Applicant / Plaintiff' ? 'Applicant / Plaintiff' : 'Respondent / Defendant'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Hearing Moment Selector Tabs */}
      <div
        role="tablist"
        aria-label="Select hearing moment to view seating and gaze direction"
        className="no-print flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md w-fit max-w-full"
      >
        {GAZE_SCENARIOS.map((item) => {
          const active = item.id === scenarioId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setScenarioId(item.id);
                setInspectedZone(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-blue-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.tabLabel}
            </button>
          );
        })}
      </div>

      {/* Main Split: CSS Grid + SVG Sightline Schematic (Left 8 cols) + Gaze Briefing (Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start print-stack">
        {/* Hybrid CSS Grid + Synchronized SVG Sightline Diagram */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-md p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 border-b border-slate-100 pb-3">
            <div className="space-y-0.5">
              <span className="block font-mono text-slate-700 font-medium">
                FRONT OF COURTROOM ↑ · VIEWED FROM PUBLIC GALLERY FACING BENCH
              </span>
              <span className="block text-[11px] text-slate-500 tabular-nums">
                Active Moment:{' '}
                <strong className="text-slate-900 font-semibold">{scenario.tabLabel}</strong>
                {zoom > 1 ? ' · Drag canvas or use arrow keys to pan' : ' · Zoom in to pan & inspect seating bays closely'}
              </span>
            </div>

            {/* Interactive Zoom & Pan Toolbar */}
            <div
              role="toolbar"
              aria-label="Courtroom layout zoom and pan controls"
              className="no-print flex flex-wrap items-center gap-1.5 shrink-0"
            >
              <div className="inline-flex items-center border border-slate-300 rounded-md bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => applyZoom((prev) => prev - ZOOM_STEP)}
                  disabled={zoom <= MIN_ZOOM}
                  aria-label="Zoom out courtroom layout"
                  title="Zoom out (-)"
                  className="p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-900"
                >
                  <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleResetView}
                  title="Reset zoom to 100% (0)"
                  aria-label={`Current zoom ${Math.round(zoom * 100)} percent. Click to reset.`}
                  className="px-2 py-1 text-[11px] font-mono font-semibold text-slate-800 border-x border-slate-200 hover:bg-slate-50 tabular-nums min-w-[48px] text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-900"
                >
                  {Math.round(zoom * 100)}%
                </button>

                <button
                  type="button"
                  onClick={() => applyZoom((prev) => prev + ZOOM_STEP)}
                  disabled={zoom >= MAX_ZOOM}
                  aria-label="Zoom in courtroom layout"
                  title="Zoom in (+)"
                  className="p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-900"
                >
                  <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleFocusActiveSeat}
                title="Zoom to 150% and center on your current seating position"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-blue-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              >
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Focus Seat</span>
              </button>

              {isTransformed && (
                <button
                  type="button"
                  onClick={handleResetView}
                  title="Reset zoom and pan (0)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Interactive Zoom & Pan Viewport */}
          <div
            ref={viewportRef}
            role="region"
            tabIndex={0}
            aria-label="Interactive Australian courtroom seating diagram. Press plus or minus to zoom, arrow keys to pan while zoomed, and zero to reset."
            onPointerDown={handleViewportPointerDown}
            onClickCapture={handleViewportClickCapture}
            onKeyDown={handleViewportKeyDown}
            className={`relative overflow-hidden bg-slate-50/70 border border-slate-200 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 ${
              zoom > 1
                ? isDragging
                  ? 'cursor-grabbing select-none touch-none'
                  : 'cursor-grab select-none touch-none'
                : ''
            }`}
          >
            {/* Subtle Pan Active Indicator inside Viewport Corner when Zoomed */}
            {zoom > 1 && (
              <div
                aria-hidden="true"
                className="no-print pointer-events-none absolute top-2.5 right-2.5 z-30 inline-flex items-center gap-1.5 px-2 py-1 text-[10px] font-mono font-medium text-slate-600 bg-white/95 border border-slate-200 rounded-xs tabular-nums"
              >
                <Move className="w-3 h-3 text-blue-900" />
                <span>{Math.round(zoom * 100)}% · Drag to pan</span>
              </div>
            )}

            {/* Transformable Stage (Reset cleanly during print) */}
            <div
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                transformOrigin: 'center center',
              }}
              className={`print-reset-transform ${
                isDragging ? '' : 'transition-transform duration-150 ease-out'
              }`}
            >
              {/* Architectural Seating Grid with Live SVG Gaze Overlay */}
              <div
                ref={gridContainerRef}
                className="relative p-4 sm:p-5 space-y-5"
              >
            {/* Synchronized SVG Gaze Cone & Sightline Vectors */}
            {svgSize.width > 0 && svgSize.height > 0 && primaryStart && primaryEnd && (
              <svg
                width={svgSize.width}
                height={svgSize.height}
                viewBox={`0 0 ${svgSize.width} ${svgSize.height}`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 overflow-visible"
              >
                <defs>
                  <linearGradient
                    id="gaze-cone-grad"
                    gradientUnits="userSpaceOnUse"
                    x1={primaryStart.x}
                    y1={primaryStart.y}
                    x2={primaryEnd.x}
                    y2={primaryEnd.y}
                  >
                    <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#d97706" stopOpacity="0.06" />
                  </linearGradient>
                  <marker
                    id="layout-gaze-arrow"
                    viewBox="0 0 10 10"
                    refX="8.5"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto"
                  >
                    <path d="M 0 1 L 9.5 5 L 0 9 z" fill="#1e3a8a" />
                  </marker>
                  <marker
                    id="layout-avoid-arrow"
                    viewBox="0 0 10 10"
                    refX="8.5"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto"
                  >
                    <path d="M 1 1 L 9 9 M 9 1 L 1 9" stroke="#b91c1c" strokeWidth="1.8" />
                  </marker>
                  <marker
                    id="layout-listen-arrow"
                    viewBox="0 0 10 10"
                    refX="8.5"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto"
                  >
                    <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#475569" />
                  </marker>
                </defs>

                {/* Primary Gaze Field-of-View Cone */}
                {primaryConePoints && (
                  <polygon points={primaryConePoints} fill="url(#gaze-cone-grad)" />
                )}

                {/* Primary Gaze Vector Line */}
                <line
                  x1={primaryStart.x}
                  y1={primaryStart.y}
                  x2={primaryEnd.x}
                  y2={primaryEnd.y}
                  stroke="#1e3a8a"
                  strokeWidth="2.5"
                  markerEnd="url(#layout-gaze-arrow)"
                />

                {/* Origin anchor ring */}
                <circle
                  cx={primaryStart.x}
                  cy={primaryStart.y}
                  r="4"
                  fill="#ffffff"
                  stroke="#1e3a8a"
                  strokeWidth="2"
                />

                {/* Secondary Reference Line (Avoid or Listen cue) */}
                {secondaryCue && secondaryStart && secondaryEnd && (
                  <g>
                    <line
                      x1={secondaryStart.x}
                      y1={secondaryStart.y}
                      x2={secondaryEnd.x}
                      y2={secondaryEnd.y}
                      stroke={secondaryCue.tone === 'avoid' ? '#b91c1c' : '#475569'}
                      strokeWidth="1.6"
                      strokeDasharray="5 4"
                      markerEnd={
                        secondaryCue.tone === 'avoid'
                          ? 'url(#layout-avoid-arrow)'
                          : 'url(#layout-listen-arrow)'
                      }
                    />
                  </g>
                )}
              </svg>
            )}

            {/* Front Wall Marker */}
            <div className="relative z-20 flex items-center justify-center">
              <span className="font-mono text-[10px] tracking-widest text-slate-500 uppercase bg-white border border-slate-200 px-3 py-0.5 rounded-xs">
                Royal / State Coat of Arms · Front Wall
              </span>
            </div>

            {/* ROW 1: Judicial Dais (Judge / Magistrate Bench) */}
            <div className="relative z-20 grid grid-cols-12 gap-3">
              <button
                ref={setZoneRef('bench')}
                type="button"
                onClick={() => setInspectedZone('bench')}
                className={`col-span-12 sm:col-span-8 sm:col-start-3 text-center rounded-md border px-4 py-3.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 ${benchState.container}`}
              >
                {benchState.roleCue && (
                  <span
                    className={`block font-mono text-[10px] font-semibold tracking-wider mb-0.5 ${benchState.kicker}`}
                  >
                    {benchState.roleCue}
                  </span>
                )}
                <span className={`block text-sm font-semibold ${benchState.title}`}>
                  Judge / Magistrate (The Bench)
                </span>
                <span className={`block text-[11px] mt-0.5 ${benchState.sub}`}>
                  Elevated dais · Address as &ldquo;Your Honour&rdquo; (or &ldquo;Member&rdquo; in tribunals)
                </span>
              </button>
            </div>

            {/* ROW 2: Well of the Court (Witness Stand · Associate Clerk · Recorder/Jury) */}
            <div className="relative z-20 grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch pt-2">
              <button
                ref={setZoneRef('witness')}
                type="button"
                onClick={() => setInspectedZone('witness')}
                className={`sm:col-span-4 text-left rounded-md border px-3.5 py-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 ${witnessState.container}`}
              >
                {witnessState.roleCue && (
                  <span
                    className={`block font-mono text-[10px] font-semibold tracking-wider mb-0.5 ${witnessState.kicker}`}
                  >
                    {witnessState.roleCue}
                  </span>
                )}
                <span className={`block text-xs font-semibold ${witnessState.title}`}>
                  Witness Stand
                </span>
                <span className={`block text-[11px] mt-0.5 leading-snug ${witnessState.sub}`}>
                  Sworn / affirmed evidence · Turn to Bench to answer
                </span>
              </button>

              <button
                ref={setZoneRef('associate')}
                type="button"
                onClick={() => setInspectedZone('associate')}
                className={`sm:col-span-4 text-center rounded-md border px-3.5 py-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 ${associateState.container}`}
              >
                {associateState.roleCue && (
                  <span
                    className={`block font-mono text-[10px] font-semibold tracking-wider mb-0.5 ${associateState.kicker}`}
                  >
                    {associateState.roleCue}
                  </span>
                )}
                <span className={`block text-xs font-semibold ${associateState.title}`}>
                  Associate / Bench Clerk
                </span>
                <span className={`block text-[11px] mt-0.5 leading-snug ${associateState.sub}`}>
                  Calls list · Pass exhibits &amp; documents here
                </span>
              </button>

              <button
                ref={setZoneRef('recorder')}
                type="button"
                onClick={() => setInspectedZone('recorder')}
                className={`sm:col-span-4 text-left rounded-md border px-3.5 py-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 ${recorderState.container}`}
              >
                <span className={`block text-xs font-semibold ${recorderState.title}`}>
                  Court Recorder / Jury Box
                </span>
                <span className={`block text-[11px] mt-0.5 leading-snug ${recorderState.sub}`}>
                  Audio transcript desk (Jury box in jury trials)
                </span>
              </button>
            </div>

            {/* ROW 3: The Bar Table (Applicant Left · Respondent Right) */}
            <div className="relative z-20 space-y-1.5 pt-3">
              <p className="text-center font-mono text-[10px] tracking-wider uppercase text-slate-500">
                The Bar Table · Legal Counsel &amp; Self-Represented Parties
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-5 items-stretch">
                {/* Left Bay: Applicant / Plaintiff */}
                <button
                  ref={setZoneRef('applicant')}
                  type="button"
                  onClick={() => setInspectedZone('applicant')}
                  className={`sm:col-span-6 text-left rounded-md border px-4 py-3.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 ${applicantState.container}`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`font-mono text-[10px] font-semibold tracking-wider ${applicantState.kicker}`}
                    >
                      {applicantState.roleCue ??
                        (isApplicant ? 'YOUR BAR TABLE SEAT' : 'OPPOSING SIDE')}
                    </span>
                    <span className={`font-mono text-[10px] ${applicantState.kicker}`}>
                      LEFT SIDE
                    </span>
                  </div>
                  <span className={`block text-sm font-semibold mt-1 ${applicantState.title}`}>
                    Applicant / Plaintiff Table
                  </span>
                  <span className={`block text-[11px] mt-0.5 leading-snug ${applicantState.sub}`}>
                    {isApplicant
                      ? 'Sit here when called · Place Court Book beside microphone'
                      : 'Applicant / Plaintiff or their legal counsel sits here'}
                  </span>
                  {/* Visual seat blocks */}
                  <div className="mt-2.5 flex items-center gap-2" aria-hidden="true">
                    <span
                      className={`h-2 w-8 rounded-xs ${
                        originZone === 'applicant'
                          ? 'bg-white/90'
                          : isApplicant
                            ? 'bg-blue-900'
                            : 'bg-slate-300'
                      }`}
                    />
                    <span
                      className={`h-2 w-8 rounded-xs ${
                        originZone === 'applicant' ? 'bg-blue-300/60' : 'bg-slate-200'
                      }`}
                    />
                    <span className={`text-[10px] ml-1 ${applicantState.sub}`}>
                      Facing Bench ↑
                    </span>
                  </div>
                </button>

                {/* Right Bay: Respondent / Defendant */}
                <button
                  ref={setZoneRef('respondent')}
                  type="button"
                  onClick={() => setInspectedZone('respondent')}
                  className={`sm:col-span-6 text-left rounded-md border px-4 py-3.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 ${respondentState.container}`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`font-mono text-[10px] font-semibold tracking-wider ${respondentState.kicker}`}
                    >
                      {respondentState.roleCue ??
                        (!isApplicant ? 'YOUR BAR TABLE SEAT' : 'OPPOSING SIDE')}
                    </span>
                    <span className={`font-mono text-[10px] ${respondentState.kicker}`}>
                      RIGHT SIDE
                    </span>
                  </div>
                  <span className={`block text-sm font-semibold mt-1 ${respondentState.title}`}>
                    Respondent / Defendant Table
                  </span>
                  <span className={`block text-[11px] mt-0.5 leading-snug ${respondentState.sub}`}>
                    {!isApplicant
                      ? 'Sit here when called · Keep response bundle tabbed'
                      : 'Respondent / Defendant or their legal counsel sits here'}
                  </span>
                  {/* Visual seat blocks */}
                  <div className="mt-2.5 flex items-center gap-2" aria-hidden="true">
                    <span
                      className={`h-2 w-8 rounded-xs ${
                        originZone === 'respondent'
                          ? 'bg-white/90'
                          : !isApplicant
                            ? 'bg-blue-900'
                            : 'bg-slate-300'
                      }`}
                    />
                    <span
                      className={`h-2 w-8 rounded-xs ${
                        originZone === 'respondent' ? 'bg-blue-300/60' : 'bg-slate-200'
                      }`}
                    />
                    <span className={`text-[10px] ml-1 ${respondentState.sub}`}>
                      Facing Bench ↑
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* BAR RAIL ARCHITECTURAL DIVIDER */}
            <div className="relative z-20 flex items-center gap-3 py-1" aria-hidden="true">
              <div className="h-px flex-1 bg-slate-400" />
              <span className="font-mono text-[10px] font-semibold tracking-wider uppercase text-slate-600 whitespace-nowrap">
                Bar Rail · Do not cross until called
              </span>
              <div className="h-px flex-1 bg-slate-400" />
            </div>

            {/* ROW 4: Public Gallery & Entrance Doorway */}
            <div className="relative z-20 grid grid-cols-12 gap-3">
              <button
                ref={setZoneRef('gallery')}
                type="button"
                onClick={() => setInspectedZone('gallery')}
                className={`col-span-12 text-center rounded-md border px-4 py-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 ${galleryState.container}`}
              >
                {galleryState.roleCue && (
                  <span
                    className={`block font-mono text-[10px] font-semibold tracking-wider mb-0.5 ${galleryState.kicker}`}
                  >
                    {galleryState.roleCue}
                  </span>
                )}
                <span className={`block text-xs font-semibold ${galleryState.title}`}>
                  Public Gallery Seating (Wait Here Before Your Case Is Called)
                </span>
                <span className={`block text-[11px] mt-0.5 ${galleryState.sub}`}>
                  Rows behind the Bar Rail for waiting litigants, family supporters &amp; public observers
                </span>
              </button>

              <button
                ref={setZoneRef('entrance')}
                type="button"
                onClick={() => setInspectedZone('entrance')}
                className={`col-span-12 sm:col-span-6 sm:col-start-4 text-center rounded-md border px-3 py-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 ${entranceState.container}`}
              >
                <span className={`block font-mono text-[11px] font-semibold ${entranceState.title}`}>
                  Public Entrance Doors · Pause &amp; Bow Toward Bench
                </span>
              </button>
            </div>
          </div>
          </div>
          </div>

          {/* Schematic Sightline Legend */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 pt-1">
            <span className="inline-flex items-center gap-2">
              <svg width="24" height="10" aria-hidden="true">
                <line x1="0" y1="5" x2="18" y2="5" stroke="#1e3a8a" strokeWidth="2.5" />
                <path d="M 16 1.5 L 23 5 L 16 8.5 z" fill="#1e3a8a" />
              </svg>
              <span>Primary gaze direction</span>
            </span>

            {secondaryCue && (
              <span className="inline-flex items-center gap-2">
                <svg width="24" height="10" aria-hidden="true">
                  <line
                    x1="0"
                    y1="5"
                    x2="22"
                    y2="5"
                    stroke={secondaryCue.tone === 'avoid' ? '#b91c1c' : '#475569'}
                    strokeWidth="1.75"
                    strokeDasharray="4 3"
                  />
                </svg>
                <span>
                  {secondaryCue.tone === 'avoid'
                    ? secondaryCue.label
                    : `Secondary cue: ${secondaryCue.label}`}
                </span>
              </span>
            )}

            <span className="text-slate-500">
              Click any seating zone to inspect its local courtroom role.
            </span>
          </div>
        </div>

        {/* Right Panel: Seating & Gaze Direction Guidance */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-md p-5 space-y-5">
          <div className="border-b border-slate-200 pb-3.5 space-y-1">
            <p className="text-xs font-medium text-blue-900">
              {scenario.tabLabel} · {previewRole}
            </p>
            <h3 className="text-base font-semibold text-slate-900 leading-snug">
              {scenario.heading}
            </h3>
          </div>

          <dl className="space-y-4 text-xs">
            <div className="space-y-1">
              <dt className="font-semibold text-slate-800 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-900 shrink-0" aria-hidden="true" />
                <span>Where to Sit or Stand</span>
              </dt>
              <dd className="text-slate-600 leading-relaxed pl-5">{scenario.whereYouAre}</dd>
            </div>

            <div className="space-y-1">
              <dt className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                <span>Direct Your Gaze Toward</span>
              </dt>
              <dd className="text-slate-900 font-medium pl-5">{scenario.primaryGazeLabel}</dd>
              <dd className="text-slate-600 leading-relaxed pl-5">{scenario.postureNote}</dd>
            </div>

            <div className="space-y-1">
              <dt className="font-semibold text-red-800 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-red-700 shrink-0" aria-hidden="true" />
                <span>Avoid Looking At</span>
              </dt>
              <dd className="text-slate-600 leading-relaxed pl-5">{scenario.avoidGazeLabel}</dd>
            </div>
          </dl>

          <div className="border-t border-slate-200 pt-4 space-y-2">
            <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              <span>Practical Hearing Cues</span>
            </p>
            <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
              {scenario.rules.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono text-[11px] font-semibold text-blue-900 tabular-nums shrink-0 mt-0.5">
                    {idx + 1}.
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          {inspectedZone && (
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-semibold text-slate-900">
                  {SEAT_INFO[inspectedZone].label}
                </p>
                <button
                  type="button"
                  onClick={() => setInspectedZone(null)}
                  className="text-[11px] text-slate-500 hover:text-slate-800 underline underline-offset-2 cursor-pointer no-print"
                >
                  Clear
                </button>
              </div>
              <p className="text-[11px] text-slate-500">{SEAT_INFO[inspectedZone].occupant}</p>
              <p className="text-xs text-slate-700 leading-relaxed pt-0.5">
                {SEAT_INFO[inspectedZone].gazeNote}
              </p>
            </div>
          )}

          <p className="text-[11px] text-slate-500 leading-relaxed border-t border-slate-100 pt-3">
            Note: While Applicants conventionally sit on the left facing the Bench across most
            Australian courts, a few courtrooms reverse left and right based on witness box
            placement—confirm briefly with the Court Officer on arrival.
          </p>
        </aside>
      </div>
    </section>
  );
}
