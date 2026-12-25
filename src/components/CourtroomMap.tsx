import { useEffect, useState } from 'react';
import { CaseProfile } from '../types/legal';

interface CourtroomMapProps {
  profile: CaseProfile;
}

type RoomFormat = 'court' | 'tribunal';

type StationId =
  | 'judge'
  | 'associate'
  | 'witness'
  | 'applicant'
  | 'respondent'
  | 'support'
  | 'gallery'
  | 'entrance';

interface StationDetail {
  id: StationId;
  title: string;
  shortLabel: string;
  roleTag: string;
  occupant: string;
  positioning: string;
  etiquetteTip: string;
}

function detectDefaultRoomFormat(courtTier: string): RoomFormat {
  const normalized = courtTier.toLowerCase();
  if (
    normalized.includes('tribunal') ||
    normalized.includes('ncat') ||
    normalized.includes('vcat') ||
    normalized.includes('qcat') ||
    normalized.includes('sacat') ||
    normalized.includes('sat') ||
    normalized.includes('acat') ||
    normalized.includes('ntcat') ||
    normalized.includes('tascat') ||
    normalized.includes('fair work')
  ) {
    return 'tribunal';
  }
  return 'court';
}

export function CourtroomMap({ profile }: CourtroomMapProps) {
  const isApplicant = profile.litigantRole === 'Applicant / Plaintiff';
  const defaultRoomFormat = detectDefaultRoomFormat(profile.courtTier);

  const [roomFormat, setRoomFormat] = useState<RoomFormat>(defaultRoomFormat);
  const [selectedStation, setSelectedStation] = useState<StationId>(
    isApplicant ? 'applicant' : 'respondent'
  );
  const [showMovementPaths, setShowMovementPaths] = useState(true);

  useEffect(() => {
    setRoomFormat(detectDefaultRoomFormat(profile.courtTier));
  }, [profile.courtTier]);

  const activeStation: StationId =
    roomFormat === 'tribunal' &&
    (selectedStation === 'associate' || selectedStation === 'support')
      ? isApplicant
        ? 'applicant'
        : 'respondent'
      : selectedStation;

  const userDisplayName = profile.litigantName.trim() || 'You (Self-Represented Litigant)';
  const opposingDisplayName = profile.opposingParty.trim() || 'Opposing Party / Legal Counsel';

  const courtStations: Record<StationId, StationDetail> = {
    judge: {
      id: 'judge',
      title: 'Judge / Magistrate (The Bench)',
      shortLabel: 'Judge / Bench',
      roleTag: 'Presiding Judicial Officer',
      occupant: 'Judge or Magistrate',
      positioning:
        'Elevated judicial dais at the front centre of the courtroom beneath the Royal or State Coat of Arms. All submissions, questions, and objections are directed here.',
      etiquetteTip:
        'Stand when the Judge or Magistrate enters or leaves and whenever you speak to the Bench. Address them as "Your Honour" and stop speaking immediately if they interrupt or take notes.',
    },
    associate: {
      id: 'associate',
      title: 'Associate / Bench Clerk',
      shortLabel: 'Associate / Clerk',
      roleTag: 'Court Officer',
      occupant: 'Judge’s Associate, Clerk of Court, or Tipstaff',
      positioning:
        'Seated directly in front of and below the Judge. Calls the court list, operates audio recording, administers oaths, and receives tendered exhibits.',
      etiquetteTip:
        'Never walk directly up to the Judge’s Bench. Pass all documents, affidavits, and exhibit copies to the Associate or Court Officer to hand up to the Judge.',
    },
    witness: {
      id: 'witness',
      title: 'Witness Stand (Witness Box)',
      shortLabel: 'Witness Stand',
      roleTag: 'Oral & Sworn Evidence',
      occupant: 'Witnesses giving sworn or affirmed evidence (including you under cross-examination)',
      positioning:
        'Enclosed stand beside the Bench with a microphone and clear sightlines to the Judge and both Legal Counsel tables.',
      etiquetteTip:
        'If called to the Witness Stand, you will take an oath or affirmation. Listen carefully to each question, answer truthfully to the Judge, and pause if an objection is raised.',
    },
    applicant: {
      id: 'applicant',
      title: isApplicant
        ? 'Legal Counsel & Party Table — Left (Your Seat)'
        : 'Legal Counsel Table — Left (Applicant / Plaintiff)',
      shortLabel: isApplicant ? 'Your Table (Applicant)' : 'Counsel Table (Left)',
      roleTag: isApplicant ? 'Your Position' : 'Opposing Legal Counsel',
      occupant: isApplicant
        ? `${userDisplayName} (${profile.litigantRole})`
        : `${opposingDisplayName} — Legal Counsel / Applicant`,
      positioning:
        'Left half of the Bar Table facing the Judge. Conventionally allocated to the Applicant, Plaintiff, or Prosecution (confirm with the Court Officer on arrival if the room reverses left/right).',
      etiquetteTip: isApplicant
        ? 'Wait in the Public Gallery until your case is called, then move inside the Bar rail to this side of the table. Place your Court Book, Affidavit, and oral outline beside the lectern/microphone.'
        : 'Opposing Legal Counsel or the Applicant opens their case first. Remain seated quietly, note any points to reply to, and wait for the Judge to invite your response.',
    },
    respondent: {
      id: 'respondent',
      title: !isApplicant
        ? 'Legal Counsel & Party Table — Right (Your Seat)'
        : 'Legal Counsel Table — Right (Respondent / Defendant)',
      shortLabel: !isApplicant ? 'Your Table (Respondent)' : 'Counsel Table (Right)',
      roleTag: !isApplicant ? 'Your Position' : 'Opposing Legal Counsel',
      occupant: !isApplicant
        ? `${userDisplayName} (${profile.litigantRole})`
        : `${opposingDisplayName} — Legal Counsel / Respondent`,
      positioning:
        'Right half of the Bar Table facing the Judge. Conventionally allocated to the Respondent, Defendant, or Defence Legal Counsel.',
      etiquetteTip: !isApplicant
        ? 'Wait in the Public Gallery until your matter is called, then step forward to this table. Keep your response affidavit, chronology, and numbered exhibits tabbed for fast citation.'
        : 'Always address the Judge rather than arguing directly across the table with opposing Legal Counsel. If counsel stands to object while you are speaking, pause and sit until the Judge rules.',
    },
    support: {
      id: 'support',
      title: 'Instructing Solicitors & Support Row',
      shortLabel: 'Support / Solicitors',
      roleTag: 'Inside the Bar',
      occupant: 'Instructing Solicitors or an approved McKenzie Friend',
      positioning:
        'Directly behind the Legal Counsel / Bar Table inside the Bar rail. Used by instructing solicitors or a quiet note-taking support person where the Judge grants leave.',
      etiquetteTip:
        'If you want a non-lawyer support person ("McKenzie Friend") to sit near you and take notes, politely ask the Judge for leave at the outset of the hearing.',
    },
    gallery: {
      id: 'gallery',
      title: 'Public Gallery',
      shortLabel: 'Public Gallery',
      roleTag: 'Waiting & Observers',
      occupant: 'Self-represented litigants waiting for mention, family supporters, and the public',
      positioning:
        'Seated rows at the rear of the courtroom behind the wooden Bar rail. Do not cross into the Bar Table area until your case is called.',
      etiquetteTip:
        'Arrive 20–30 minutes early, check in with the Court Officer, turn your phone completely off, and wait quietly here until your matter name or file number is called.',
    },
    entrance: {
      id: 'entrance',
      title: 'Public Entrance Doors',
      shortLabel: 'Public Entrance',
      roleTag: 'Entry & Bowing Protocol',
      occupant: 'Main access doors from the courthouse foyer',
      positioning:
        'Rear double doors opening into the Public Gallery directly opposite the Judge’s Bench.',
      etiquetteTip:
        'Whenever you enter or leave while the Judge is on the Bench, pause briefly inside the doorway and give a small nod of the head toward the Coat of Arms / Bench.',
    },
  };

  const tribunalStations: Record<
    Extract<StationId, 'judge' | 'witness' | 'applicant' | 'respondent' | 'gallery' | 'entrance'>,
    StationDetail
  > = {
    judge: {
      id: 'judge',
      title: 'Tribunal Member’s Desk',
      shortLabel: 'Tribunal Member',
      roleTag: 'Presiding Officer',
      occupant: 'Tribunal Member or Senior Member',
      positioning:
        'Positioned at the head of the hearing room, either slightly raised or level with the parties. The Member typically runs the audio recording directly without a separate Associate.',
      etiquetteTip:
        'Address the presiding officer as "Member" or "Senior Member". Tribunals are less formal than courts, so parties ordinarily remain seated while speaking unless invited to stand.',
    },
    witness: {
      id: 'witness',
      title: 'Witness Stand / Evidence Chair',
      shortLabel: 'Witness Stand',
      roleTag: 'Sworn Evidence',
      occupant: 'Witnesses (or parties taking an oath or affirmation)',
      positioning:
        'Positioned beside the Member’s desk with a microphone, or in smaller hearing rooms evidence may be given from your party table.',
      etiquetteTip:
        'Bring three clean copies of any document you plan to hand up (one for the Member, one for the other side, and one for yourself).',
    },
    applicant: {
      id: 'applicant',
      title: isApplicant
        ? 'Party & Legal Counsel Table — Left (Your Seat)'
        : 'Party & Legal Counsel Table — Left (Applicant)',
      shortLabel: isApplicant ? 'Your Table (Applicant)' : 'Applicant Table',
      roleTag: isApplicant ? 'Your Position' : 'Opposing Side',
      occupant: isApplicant
        ? `${userDisplayName} (${profile.litigantRole})`
        : `${opposingDisplayName} (Applicant / Representative)`,
      positioning:
        'Left side of the party table facing the Tribunal Member, equipped with a shared desk microphone and room to open your hearing binder.',
      etiquetteTip: isApplicant
        ? 'Keep your indexed Court Book and Chronology open beside the desk microphone. Speak steadily toward the microphone and address the Member, not the opposing party.'
        : 'The Applicant normally outlines their claim first. Take calm written notes of any disputed facts and raise them concisely when the Member turns to you.',
    },
    respondent: {
      id: 'respondent',
      title: !isApplicant
        ? 'Party & Legal Counsel Table — Right (Your Seat)'
        : 'Party & Legal Counsel Table — Right (Respondent)',
      shortLabel: !isApplicant ? 'Your Table (Respondent)' : 'Respondent Table',
      roleTag: !isApplicant ? 'Your Position' : 'Opposing Side',
      occupant: !isApplicant
        ? `${userDisplayName} (${profile.litigantRole})`
        : `${opposingDisplayName} (Respondent / Representative)`,
      positioning:
        'Right side of the party table facing the Tribunal Member, opposite the Applicant side.',
      etiquetteTip: !isApplicant
        ? 'Keep your response affidavit and supporting records tabbed in chronological order. Wait for the Member to invite your submissions before replying.'
        : 'In tribunals, opposing parties may appear personally or with a lawyer/agent where leave is granted. Direct every submission to the Member rather than across the table.',
    },
    gallery: {
      id: 'gallery',
      title: 'Support & Observer Seating',
      shortLabel: 'Observer Seating',
      roleTag: 'Rear of Hearing Room',
      occupant: 'Support persons, interpreters, or observers',
      positioning:
        'Compact seating row behind the party tables. Most tribunal parties wait in the outside foyer until called into the room.',
      etiquetteTip:
        'Register your attendance at the Tribunal foyer kiosk or counter and wait outside until your room number and matter are called.',
    },
    entrance: {
      id: 'entrance',
      title: 'Hearing Room Entrance',
      shortLabel: 'Room Entrance',
      roleTag: 'Entry Protocol',
      occupant: 'Entry door from the Tribunal waiting foyer',
      positioning:
        'Entrance door at the rear of the hearing room. Enter promptly when the Member or registry officer announces your matter.',
      etiquetteTip:
        'Ensure mobile phones are switched off before stepping inside. A formal bow is usually unnecessary in tribunals, though a polite nod and "Good morning, Member" is expected.',
    },
  };

  const stationOrder: StationId[] =
    roomFormat === 'court'
      ? ['judge', 'applicant', 'respondent', 'witness', 'associate', 'support', 'gallery', 'entrance']
      : ['judge', 'applicant', 'respondent', 'witness', 'gallery', 'entrance'];

  const currentStationMap = roomFormat === 'court' ? courtStations : tribunalStations;
  const currentDetail: StationDetail =
    (currentStationMap as Record<string, StationDetail>)[activeStation] ?? courtStations.judge;

  const handleStationKeyDown = (e: React.KeyboardEvent, id: StationId) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelectedStation(id);
    }
  };

  const getZoneColors = (id: StationId) => {
    const isSelected = activeStation === id;
    const isUserSeat =
      (id === 'applicant' && isApplicant) || (id === 'respondent' && !isApplicant);
    const isOpposingSeat =
      (id === 'applicant' && !isApplicant) || (id === 'respondent' && isApplicant);

    if (isUserSeat) {
      return {
        fill: isSelected ? '#1e3a8a' : '#dbeafe',
        stroke: '#1e3a8a',
        strokeWidth: isSelected ? 2.25 : 1.5,
        text: isSelected ? '#ffffff' : '#1e3a8a',
        subtext: isSelected ? '#dbeafe' : '#1e40af',
      };
    }

    if (id === 'judge') {
      return {
        fill: isSelected ? '#0f172a' : '#fef3c7',
        stroke: isSelected ? '#0f172a' : '#b45309',
        strokeWidth: isSelected ? 2.25 : 1.5,
        text: isSelected ? '#ffffff' : '#78350f',
        subtext: isSelected ? '#cbd5e1' : '#92400e',
      };
    }

    if (isOpposingSeat) {
      return {
        fill: isSelected ? '#334155' : '#f1f5f9',
        stroke: isSelected ? '#0f172a' : '#64748b',
        strokeWidth: isSelected ? 2.25 : 1.5,
        text: isSelected ? '#ffffff' : '#0f172a',
        subtext: isSelected ? '#e2e8f0' : '#475569',
      };
    }

    return {
      fill: isSelected ? '#1e293b' : '#f8fafc',
      stroke: isSelected ? '#0f172a' : '#94a3b8',
      strokeWidth: isSelected ? 2 : 1.25,
      text: isSelected ? '#ffffff' : '#1e293b',
      subtext: isSelected ? '#cbd5e1' : '#64748b',
    };
  };

  const judgeStyle = getZoneColors('judge');
  const associateStyle = getZoneColors('associate');
  const witnessStyle = getZoneColors('witness');
  const applicantStyle = getZoneColors('applicant');
  const respondentStyle = getZoneColors('respondent');
  const supportStyle = getZoneColors('support');
  const galleryStyle = getZoneColors('gallery');
  const entranceStyle = getZoneColors('entrance');

  const userTableCenterX = isApplicant ? 204 : 436;

  return (
    <section
      aria-labelledby="courtroom-map-heading"
      className="space-y-5 print-avoid-break print-section-break"
    >
      {/* Section Header + Controls */}
      <div className="border-b border-slate-200 pb-3.5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 id="courtroom-map-heading" className="text-xl font-semibold text-slate-900">
            Australian Courtroom Map &amp; Seating Schematic
          </h2>
          <p className="text-xs text-slate-500">
            Schematic floorplan oriented from the public doors facing the Judge. Select any
            labeled station to inspect seating responsibilities and hearing-day movement rules.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-3 self-start lg:self-auto shrink-0">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showMovementPaths}
              onChange={(e) => setShowMovementPaths(e.target.checked)}
              className="rounded border-slate-300 text-blue-900 focus:ring-blue-900 cursor-pointer"
            />
            <span>Show movement &amp; speaking paths</span>
          </label>

          <div
            role="group"
            aria-label="Select courtroom schematic format"
            className="inline-flex rounded-md border border-slate-300 bg-white p-0.5"
          >
            <button
              type="button"
              onClick={() => setRoomFormat('court')}
              aria-pressed={roomFormat === 'court'}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                roomFormat === 'court'
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Courtroom
            </button>
            <button
              type="button"
              onClick={() => setRoomFormat('tribunal')}
              aria-pressed={roomFormat === 'tribunal'}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                roomFormat === 'tribunal'
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tribunal Room
            </button>
          </div>
        </div>
      </div>

      {/* Schematic Diagram + Station Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start print-stack">
        {/* Architectural Schematic SVG */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-md p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 border-b border-slate-100 pb-2.5">
            <span className="font-mono text-slate-700 font-medium">
              {roomFormat === 'court'
                ? 'SCHEMATIC · AUSTRALIAN COURTROOM (LOCAL / MAGISTRATES / SUPREME / FEDERAL)'
                : 'SCHEMATIC · CIVIL TRIBUNAL HEARING ROOM (NCAT / VCAT / QCAT)'}
            </span>
            <span>
              Your role:{' '}
              <strong className="font-semibold text-blue-900">{profile.litigantRole}</strong>
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 640 490"
              role="img"
              aria-label={`Courtroom Map schematic of a typical Australian ${
                roomFormat === 'court' ? 'courtroom' : 'tribunal hearing room'
              } labeling the ${
                roomFormat === 'court' ? 'Judge Bench' : 'Tribunal Member desk'
              }, Witness Stand, Legal Counsel tables for Applicant and Respondent, Associate desk, and Public Gallery`}
              className="w-full h-auto max-w-[640px] mx-auto block select-none"
            >
              <defs>
                <marker
                  id="arrow-navy"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5.5"
                  markerHeight="5.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#1e3a8a" />
                </marker>
                <marker
                  id="arrow-slate"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5.5"
                  markerHeight="5.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#64748b" />
                </marker>
              </defs>

              {/* Outer Architectural Wall Frame */}
              <rect
                x="18"
                y="18"
                width="604"
                height="454"
                rx="4"
                fill="#ffffff"
                stroke="#94a3b8"
                strokeWidth="2"
              />
              {/* Inner wall architectural line */}
              <rect
                x="23"
                y="23"
                width="594"
                height="444"
                rx="2"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="1"
              />

              {/* Subtle Architectural Drafting Centerline */}
              <line
                x1="320"
                y1="23"
                x2="320"
                y2="467"
                stroke="#f1f5f9"
                strokeWidth="1"
                strokeDasharray="4 4"
              />

              {/* Front Coat of Arms Wall Marker */}
              <rect
                x="266"
                y="27"
                width="108"
                height="16"
                rx="2"
                fill="#f8fafc"
                stroke="#cbd5e1"
                strokeWidth="1"
              />
              <text
                x="320"
                y="38"
                textAnchor="middle"
                fontSize="8.5"
                fontFamily="IBM Plex Mono, monospace"
                fill="#475569"
                letterSpacing="0.06em"
              >
                {roomFormat === 'court' ? 'COAT OF ARMS' : 'FRONT OF ROOM'}
              </text>

              {/* 1. JUDGE / MAGISTRATE BENCH */}
              <g
                role="button"
                tabIndex={0}
                aria-label={`${currentStationMap.judge.title}: ${currentStationMap.judge.occupant}`}
                aria-pressed={activeStation === 'judge'}
                onClick={() => setSelectedStation('judge')}
                onKeyDown={(e) => handleStationKeyDown(e, 'judge')}
                className="cursor-pointer focus:outline-none"
              >
                {/* Elevated dais architectural step */}
                <rect
                  x="192"
                  y="49"
                  width="256"
                  height="64"
                  rx="3"
                  fill="#fafaf9"
                  stroke="#cbd5e1"
                  strokeWidth="1"
                  strokeDasharray={roomFormat === 'court' ? undefined : '3 3'}
                />
                {/* Judge chair behind bench */}
                <rect x="302" y="52" width="36" height="7" rx="2" fill="#d97706" opacity="0.45" />
                {/* Bench desk */}
                <rect
                  x="204"
                  y="60"
                  width="232"
                  height="46"
                  rx="3"
                  fill={judgeStyle.fill}
                  stroke={judgeStyle.stroke}
                  strokeWidth={judgeStyle.strokeWidth}
                />
                <text
                  x="320"
                  y="80"
                  textAnchor="middle"
                  fontSize="12.5"
                  fontWeight="700"
                  fontFamily="Public Sans, sans-serif"
                  fill={judgeStyle.text}
                >
                  {roomFormat === 'court' ? 'JUDGE / MAGISTRATE' : 'TRIBUNAL MEMBER'}
                </text>
                <text
                  x="320"
                  y="96"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontFamily="IBM Plex Mono, monospace"
                  fill={judgeStyle.subtext}
                >
                  {roomFormat === 'court'
                    ? 'The Bench · Address as "Your Honour"'
                    : 'Presiding Desk · Address as "Member"'}
                </text>
              </g>

              {/* 2. ASSOCIATE / BENCH CLERK (Courtroom Only) */}
              {roomFormat === 'court' && (
                <g
                  role="button"
                  tabIndex={0}
                  aria-label={`${courtStations.associate.title}: ${courtStations.associate.occupant}`}
                  aria-pressed={activeStation === 'associate'}
                  onClick={() => setSelectedStation('associate')}
                  onKeyDown={(e) => handleStationKeyDown(e, 'associate')}
                  className="cursor-pointer focus:outline-none"
                >
                  <rect
                    x="224"
                    y="122"
                    width="192"
                    height="38"
                    rx="3"
                    fill={associateStyle.fill}
                    stroke={associateStyle.stroke}
                    strokeWidth={associateStyle.strokeWidth}
                  />
                  <text
                    x="320"
                    y="139"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="Public Sans, sans-serif"
                    fill={associateStyle.text}
                  >
                    Associate / Bench Clerk
                  </text>
                  <text
                    x="320"
                    y="152"
                    textAnchor="middle"
                    fontSize="8.8"
                    fontFamily="IBM Plex Mono, monospace"
                    fill={associateStyle.subtext}
                  >
                    Hand Exhibits Here · Court Record
                  </text>
                </g>
              )}

              {/* 3. WITNESS STAND */}
              <g
                role="button"
                tabIndex={0}
                aria-label={`${currentStationMap.witness.title}: ${currentStationMap.witness.occupant}`}
                aria-pressed={activeStation === 'witness'}
                onClick={() => setSelectedStation('witness')}
                onKeyDown={(e) => handleStationKeyDown(e, 'witness')}
                className="cursor-pointer focus:outline-none"
              >
                <rect
                  x="40"
                  y={roomFormat === 'court' ? 94 : 108}
                  width="124"
                  height="66"
                  rx="3"
                  fill={witnessStyle.fill}
                  stroke={witnessStyle.stroke}
                  strokeWidth={witnessStyle.strokeWidth}
                />
                {/* Witness chair symbol */}
                <rect
                  x="46"
                  y={roomFormat === 'court' ? 114 : 128}
                  width="7"
                  height="26"
                  rx="2"
                  fill="#94a3b8"
                  opacity="0.6"
                />
                <text
                  x="105"
                  y={roomFormat === 'court' ? 123 : 137}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  fontFamily="Public Sans, sans-serif"
                  fill={witnessStyle.text}
                >
                  WITNESS STAND
                </text>
                <text
                  x="105"
                  y={roomFormat === 'court' ? 139 : 153}
                  textAnchor="middle"
                  fontSize="8.8"
                  fontFamily="IBM Plex Mono, monospace"
                  fill={witnessStyle.subtext}
                >
                  Sworn / Affirmed Evidence
                </text>
              </g>

              {/* Architectural Context Note on Opposite Side Wall (Courtroom Only) */}
              {roomFormat === 'court' && (
                <g aria-hidden="true">
                  <rect
                    x="484"
                    y="96"
                    width="116"
                    height="60"
                    rx="3"
                    fill="#f8fafc"
                    stroke="#e2e8f0"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <text
                    x="542"
                    y="123"
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="Public Sans, sans-serif"
                    fill="#94a3b8"
                  >
                    Court Reporter /
                  </text>
                  <text
                    x="542"
                    y="137"
                    textAnchor="middle"
                    fontSize="9.5"
                    fontFamily="Public Sans, sans-serif"
                    fill="#94a3b8"
                  >
                    Jury Box (if Jury)
                  </text>
                </g>
              )}

              {/* Optional Hearing-Day Movement & Speaking Paths Overlay */}
              {showMovementPaths && (
                <g aria-hidden="true">
                  {/* Path 1: Speaking sightline from your seat to the Judge */}
                  <path
                    d={
                      roomFormat === 'court'
                        ? `M ${userTableCenterX} 206 Q ${
                            isApplicant ? 236 : 404
                          } 172 ${isApplicant ? 286 : 354} 112`
                        : `M ${userTableCenterX} 206 Q ${
                            isApplicant ? 242 : 398
                          } 160 ${isApplicant ? 290 : 350} 112`
                    }
                    fill="none"
                    stroke="#1e3a8a"
                    strokeWidth="1.4"
                    strokeDasharray="4 3"
                    markerEnd="url(#arrow-navy)"
                  />
                  <text
                    x={isApplicant ? 200 : 440}
                    y={roomFormat === 'court' ? 182 : 170}
                    textAnchor="middle"
                    fontSize="8.2"
                    fontWeight="600"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#1e3a8a"
                  >
                    SPEAK TO {roomFormat === 'court' ? 'JUDGE' : 'MEMBER'}
                  </text>

                  {/* Path 2: Pass exhibits via Associate (Courtroom only) */}
                  {roomFormat === 'court' && (
                    <>
                      <line
                        x1="320"
                        y1="204"
                        x2="320"
                        y2="164"
                        stroke="#64748b"
                        strokeWidth="1.25"
                        strokeDasharray="3 3"
                        markerEnd="url(#arrow-slate)"
                      />
                      <text
                        x="320"
                        y="188"
                        textAnchor="middle"
                        fontSize="7.8"
                        fontFamily="IBM Plex Mono, monospace"
                        fill="#475569"
                      >
                        EXHIBITS VIA CLERK
                      </text>
                    </>
                  )}

                  {/* Path 3: Walk from Public Gallery through Bar Rail when called */}
                  <path
                    d={`M 320 ${roomFormat === 'court' ? 372 : 352} L 320 ${
                      roomFormat === 'court' ? 344 : 312
                    } Q 320 ${roomFormat === 'court' ? 290 : 284} ${userTableCenterX} 284`}
                    fill="none"
                    stroke="#1e3a8a"
                    strokeWidth="1.3"
                    strokeDasharray="4 3"
                    opacity="0.7"
                    markerEnd="url(#arrow-navy)"
                  />
                </g>
              )}

              {/* Legal Counsel / Bar Table Group Label */}
              <text
                x="320"
                y="201"
                textAnchor="middle"
                fontSize="9"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
                fill="#475569"
                letterSpacing="0.07em"
              >
                {roomFormat === 'court'
                  ? 'LEGAL COUNSEL & PARTY TABLES (BAR TABLE)'
                  : 'PARTY & LEGAL COUNSEL TABLES'}
              </text>

              {/* 4. LEFT TABLE: APPLICANT / PLAINTIFF */}
              <g
                role="button"
                tabIndex={0}
                aria-label={`${currentStationMap.applicant.title}: ${currentStationMap.applicant.occupant}`}
                aria-pressed={activeStation === 'applicant'}
                onClick={() => setSelectedStation('applicant')}
                onKeyDown={(e) => handleStationKeyDown(e, 'applicant')}
                className="cursor-pointer focus:outline-none"
              >
                <rect
                  x="92"
                  y="210"
                  width="224"
                  height="68"
                  rx="3"
                  fill={applicantStyle.fill}
                  stroke={applicantStyle.stroke}
                  strokeWidth={applicantStyle.strokeWidth}
                />
                {/* Small lectern / microphone schematic symbol */}
                <rect
                  x="192"
                  y="214"
                  width="24"
                  height="5"
                  rx="1"
                  fill={applicantStyle.text}
                  opacity="0.35"
                />
                {/* Chairs behind table */}
                <rect
                  x="140"
                  y="283"
                  width="36"
                  height="7"
                  rx="2"
                  fill={isApplicant ? '#1e3a8a' : '#cbd5e1'}
                />
                <rect x="230" y="283" width="36" height="7" rx="2" fill="#cbd5e1" />

                <text
                  x="204"
                  y="233"
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                  fill={applicantStyle.subtext}
                  letterSpacing="0.05em"
                >
                  {isApplicant ? '★ YOUR SEAT (SELF-REP)' : 'OPPOSING LEGAL COUNSEL'}
                </text>
                <text
                  x="204"
                  y="251"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fontFamily="Public Sans, sans-serif"
                  fill={applicantStyle.text}
                >
                  Applicant / Plaintiff Table
                </text>
                <text
                  x="204"
                  y="266"
                  textAnchor="middle"
                  fontSize="9.2"
                  fontFamily="Public Sans, sans-serif"
                  fill={applicantStyle.subtext}
                >
                  Left side facing {roomFormat === 'court' ? 'Judge' : 'Member'}
                </text>
              </g>

              {/* 5. RIGHT TABLE: RESPONDENT / DEFENDANT */}
              <g
                role="button"
                tabIndex={0}
                aria-label={`${currentStationMap.respondent.title}: ${currentStationMap.respondent.occupant}`}
                aria-pressed={activeStation === 'respondent'}
                onClick={() => setSelectedStation('respondent')}
                onKeyDown={(e) => handleStationKeyDown(e, 'respondent')}
                className="cursor-pointer focus:outline-none"
              >
                <rect
                  x="324"
                  y="210"
                  width="224"
                  height="68"
                  rx="3"
                  fill={respondentStyle.fill}
                  stroke={respondentStyle.stroke}
                  strokeWidth={respondentStyle.strokeWidth}
                />
                {/* Small lectern / microphone schematic symbol */}
                <rect
                  x="424"
                  y="214"
                  width="24"
                  height="5"
                  rx="1"
                  fill={respondentStyle.text}
                  opacity="0.35"
                />
                {/* Chairs behind table */}
                <rect
                  x="374"
                  y="283"
                  width="36"
                  height="7"
                  rx="2"
                  fill={!isApplicant ? '#1e3a8a' : '#cbd5e1'}
                />
                <rect x="464" y="283" width="36" height="7" rx="2" fill="#cbd5e1" />

                <text
                  x="436"
                  y="233"
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                  fill={respondentStyle.subtext}
                  letterSpacing="0.05em"
                >
                  {!isApplicant ? '★ YOUR SEAT (SELF-REP)' : 'OPPOSING LEGAL COUNSEL'}
                </text>
                <text
                  x="436"
                  y="251"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fontFamily="Public Sans, sans-serif"
                  fill={respondentStyle.text}
                >
                  Respondent / Defendant Table
                </text>
                <text
                  x="436"
                  y="266"
                  textAnchor="middle"
                  fontSize="9.2"
                  fontFamily="Public Sans, sans-serif"
                  fill={respondentStyle.subtext}
                >
                  Right side facing {roomFormat === 'court' ? 'Judge' : 'Member'}
                </text>
              </g>

              {/* 6. INSTRUCTING SOLICITORS / SUPPORT ROW (Courtroom Only) */}
              {roomFormat === 'court' && (
                <g
                  role="button"
                  tabIndex={0}
                  aria-label={`${courtStations.support.title}: ${courtStations.support.occupant}`}
                  aria-pressed={activeStation === 'support'}
                  onClick={() => setSelectedStation('support')}
                  onKeyDown={(e) => handleStationKeyDown(e, 'support')}
                  className="cursor-pointer focus:outline-none"
                >
                  <rect
                    x="132"
                    y="302"
                    width="376"
                    height="32"
                    rx="3"
                    fill={supportStyle.fill}
                    stroke={supportStyle.stroke}
                    strokeWidth={supportStyle.strokeWidth}
                  />
                  <text
                    x="320"
                    y="322"
                    textAnchor="middle"
                    fontSize="10.2"
                    fontWeight="500"
                    fontFamily="Public Sans, sans-serif"
                    fill={supportStyle.text}
                  >
                    Instructing Solicitors / Approved Support Person (McKenzie Friend)
                  </text>
                </g>
              )}

              {/* BAR RAIL DIVIDER */}
              <g aria-hidden="true">
                <line
                  x1="34"
                  y1={roomFormat === 'court' ? 348 : 316}
                  x2="280"
                  y2={roomFormat === 'court' ? 348 : 316}
                  stroke={roomFormat === 'court' ? '#475569' : '#cbd5e1'}
                  strokeWidth={roomFormat === 'court' ? 2.25 : 1.25}
                  strokeDasharray={roomFormat === 'court' ? undefined : '4 4'}
                />
                <line
                  x1="360"
                  y1={roomFormat === 'court' ? 348 : 316}
                  x2="606"
                  y2={roomFormat === 'court' ? 348 : 316}
                  stroke={roomFormat === 'court' ? '#475569' : '#cbd5e1'}
                  strokeWidth={roomFormat === 'court' ? 2.25 : 1.25}
                  strokeDasharray={roomFormat === 'court' ? undefined : '4 4'}
                />
                <text
                  x="320"
                  y={roomFormat === 'court' ? 351 : 319}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="600"
                  fontFamily="IBM Plex Mono, monospace"
                  fill="#64748b"
                >
                  {roomFormat === 'court' ? 'BAR RAIL' : 'WALKWAY'}
                </text>
              </g>

              {/* 7. PUBLIC GALLERY */}
              <g
                role="button"
                tabIndex={0}
                aria-label={`${currentStationMap.gallery.title}: ${currentStationMap.gallery.occupant}`}
                aria-pressed={activeStation === 'gallery'}
                onClick={() => setSelectedStation('gallery')}
                onKeyDown={(e) => handleStationKeyDown(e, 'gallery')}
                className="cursor-pointer focus:outline-none"
              >
                <rect
                  x="76"
                  y={roomFormat === 'court' ? 364 : 342}
                  width="488"
                  height="52"
                  rx="3"
                  fill={galleryStyle.fill}
                  stroke={galleryStyle.stroke}
                  strokeWidth={galleryStyle.strokeWidth}
                />
                <text
                  x="320"
                  y={roomFormat === 'court' ? 386 : 364}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  fontFamily="Public Sans, sans-serif"
                  fill={galleryStyle.text}
                >
                  {roomFormat === 'court'
                    ? 'PUBLIC GALLERY (WAIT HERE UNTIL CALLED)'
                    : 'SUPPORT & OBSERVER SEATING'}
                </text>
                <text
                  x="320"
                  y={roomFormat === 'court' ? 402 : 380}
                  textAnchor="middle"
                  fontSize="9.2"
                  fontFamily="IBM Plex Mono, monospace"
                  fill={galleryStyle.subtext}
                >
                  {roomFormat === 'court'
                    ? 'Litigants waiting for mention, family supporters & public'
                    : 'Most Tribunal parties wait in the outside foyer until called'}
                </text>
              </g>

              {/* 8. PUBLIC ENTRANCE DOORS + ARCHITECTURAL DOOR SWING ARCS */}
              <g
                role="button"
                tabIndex={0}
                aria-label={`${currentStationMap.entrance.title}: ${currentStationMap.entrance.occupant}`}
                aria-pressed={activeStation === 'entrance'}
                onClick={() => setSelectedStation('entrance')}
                onKeyDown={(e) => handleStationKeyDown(e, 'entrance')}
                className="cursor-pointer focus:outline-none"
              >
                {/* Architectural double-door swing arcs */}
                <path
                  d="M 272 467 A 22 22 0 0 1 294 445"
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
                <path
                  d="M 368 467 A 22 22 0 0 0 346 445"
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
                <rect
                  x="212"
                  y="430"
                  width="216"
                  height="28"
                  rx="3"
                  fill={entranceStyle.fill}
                  stroke={entranceStyle.stroke}
                  strokeWidth={entranceStyle.strokeWidth}
                />
                <text
                  x="320"
                  y="448"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="IBM Plex Mono, monospace"
                  fill={entranceStyle.text}
                >
                  {roomFormat === 'court'
                    ? 'PUBLIC ENTRANCE · BOW TO BENCH'
                    : 'HEARING ROOM ENTRANCE'}
                </text>
              </g>
            </svg>
          </div>

          {/* Schematic Key */}
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-[11px] text-slate-600">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block w-3 h-3 rounded-[2px] bg-blue-100 border border-blue-900"
                />
                Your seat
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block w-3 h-3 rounded-[2px] bg-amber-100 border border-amber-700"
                />
                Judge / Bench
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block w-3 h-3 rounded-[2px] bg-slate-100 border border-slate-500"
                />
                Opposing Legal Counsel
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block w-3 h-3 rounded-[2px] bg-slate-50 border border-slate-400"
                />
                Witness, Clerk &amp; Gallery
              </span>
            </div>
            <span className="text-slate-400">
              Confirm table side with the Court Officer if unsure
            </span>
          </div>
        </div>

        {/* Right Side: Selected Station Guide & Quick Index */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-md divide-y divide-slate-200">
          <div className="p-5 space-y-4">
            <div className="space-y-1">
              <p className="text-[11px] font-mono font-semibold uppercase tracking-wide text-blue-900">
                {currentDetail.roleTag}
              </p>
              <h3 className="text-base font-semibold text-slate-900">{currentDetail.title}</h3>
              <p className="text-xs text-slate-600">
                <span className="font-medium text-slate-800">Occupant:</span>{' '}
                {currentDetail.occupant}
              </p>
            </div>

            <div className="space-y-3 text-xs leading-relaxed">
              <div>
                <p className="font-semibold text-slate-800 mb-0.5">Location in schematic</p>
                <p className="text-slate-600">{currentDetail.positioning}</p>
              </div>

              <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
                <p className="font-semibold text-slate-800 mb-0.5">
                  Self-represented litigant guidance
                </p>
                <p className="text-slate-600">{currentDetail.etiquetteTip}</p>
              </div>
            </div>
          </div>

          {/* Clickable Station Index */}
          <div className="p-4 bg-slate-50/60 space-y-2.5 no-print">
            <p className="text-[11px] font-semibold text-slate-600">
              Select a labeled courtroom position
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {stationOrder.map((id) => {
                const station = (currentStationMap as Record<string, StationDetail>)[id];
                if (!station) return null;
                const isSelected = activeStation === id;
                const isUserSeat =
                  (id === 'applicant' && isApplicant) ||
                  (id === 'respondent' && !isApplicant);

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedStation(id)}
                    aria-pressed={isSelected}
                    className={`text-left px-2.5 py-2 rounded text-xs transition-colors cursor-pointer border ${
                      isSelected
                        ? 'bg-blue-900 text-white border-blue-900 font-medium'
                        : isUserSeat
                          ? 'bg-blue-50/70 text-blue-950 border-blue-200 hover:bg-blue-100/70 font-medium'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span className="block truncate">{station.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
