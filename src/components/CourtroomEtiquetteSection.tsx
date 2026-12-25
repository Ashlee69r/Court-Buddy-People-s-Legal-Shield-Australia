import { useState } from 'react';
import { Gavel, Scale, Shirt, Users } from 'lucide-react';
import {
  COURTROOM_ETIQUETTE_GUIDELINES,
  EtiquetteGuideline,
} from '../data/australianLegalData';

type EtiquettePillar = EtiquetteGuideline['category'];
type EtiquetteFilter = 'All' | EtiquettePillar;

const PILLARS: {
  id: EtiquettePillar;
  index: string;
  heading: string;
  subtitle: string;
}[] = [
  {
    id: 'Dress Code',
    index: '01.',
    heading: 'Dress Code',
    subtitle: 'Conservative attire, headwear & security screening',
  },
  {
    id: 'Addressing the Judge',
    index: '02.',
    heading: 'Addressing the Judge',
    subtitle: 'Forms of address, standing & speaking through the Bench',
  },
  {
    id: 'Public Gallery',
    index: '03.',
    heading: 'Public Gallery Conduct',
    subtitle: 'Bowing at entry, waiting behind the Bar rail & device silence',
  },
];

const FILTER_OPTIONS: EtiquetteFilter[] = [
  'All',
  'Dress Code',
  'Addressing the Judge',
  'Public Gallery',
];

function PillarIcon({ pillar }: { pillar: EtiquettePillar }) {
  if (pillar === 'Dress Code') {
    return <Shirt className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />;
  }
  if (pillar === 'Addressing the Judge') {
    return <Gavel className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />;
  }
  return <Users className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />;
}

export function CourtroomEtiquetteSection() {
  const [filter, setFilter] = useState<EtiquetteFilter>('All');

  const visiblePillars =
    filter === 'All' ? PILLARS : PILLARS.filter((pillar) => pillar.id === filter);

  return (
    <section
      aria-labelledby="etiquette-heading"
      className="space-y-5 print-section-break"
    >
      {/* Header + Filter Controls */}
      <div className="border-b border-slate-200 pb-3.5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2
            id="etiquette-heading"
            className="text-xl font-semibold text-slate-900 flex items-center gap-2"
          >
            <Scale className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />
            <span>Courtroom Etiquette for Self-Represented Litigants</span>
          </h2>
          <p className="text-xs text-slate-500">
            Essential Australian courtroom decorum covering dress code, addressing the Judge or
            Magistrate, and respectful conduct while waiting in the public gallery.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter courtroom etiquette topics"
          className="no-print flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md self-start lg:self-auto shrink-0"
        >
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              aria-pressed={filter === option}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === option
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {option === 'All' ? 'All Guidelines' : option}
            </button>
          ))}
        </div>
      </div>

      {/* Three-Pillar Editorial Grid */}
      <div
        className={`grid grid-cols-1 gap-6 print-stack ${
          visiblePillars.length === 1 ? 'lg:grid-cols-1' : 'lg:grid-cols-3'
        }`}
      >
        {visiblePillars.map((pillar) => {
          const items = COURTROOM_ETIQUETTE_GUIDELINES.filter(
            (g) => g.category === pillar.id
          );

          return (
            <div
              key={pillar.id}
              className="bg-white border border-slate-200 rounded-md flex flex-col print-avoid-break"
            >
              <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <PillarIcon pillar={pillar.id} />
                    <span>{pillar.heading}</span>
                  </h3>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {pillar.index}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{pillar.subtitle}</p>
              </div>

              <dl className="divide-y divide-slate-200 px-5 flex-1">
                {items.map((item) => (
                  <div key={item.id} className="py-4 space-y-1.5 print-avoid-break">
                    <dt className="text-sm font-semibold text-slate-900 leading-snug">
                      {item.title}
                    </dt>
                    <dd className="text-xs text-slate-700 leading-relaxed">{item.rule}</dd>
                    <dd className="text-xs text-slate-500 leading-relaxed pt-0.5">
                      <span className="font-medium text-slate-600">Tip:</span> {item.practicalTip}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        })}
      </div>
    </section>
  );
}
