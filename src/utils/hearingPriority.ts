import { calculateDaysUntil } from '../data/australianLegalData';
import { ChecklistItem } from '../types/legal';

export type TaskPriority = 'Critical' | 'High' | 'Standard' | 'Completed';

export type HearingPhase =
  | 'unscheduled'
  | 'past'
  | 'hearing-day'
  | 'critical-window'
  | 'pre-hearing-crunch'
  | 'active-prep'
  | 'early-planning';

export interface PrioritizedChecklistItem {
  item: ChecklistItem;
  priority: TaskPriority;
  priorityRank: number;
  stageWeight: number;
  rationale: string;
}

export interface HearingPrioritySummary {
  daysRemaining: number | null;
  phase: HearingPhase;
  phaseLabel: string;
  phaseGuidance: string;
  items: PrioritizedChecklistItem[];
  criticalCount: number;
  highCount: number;
  standardCount: number;
  completedCount: number;
}

const PRIORITY_RANK: Record<TaskPriority, number> = {
  Critical: 0,
  High: 1,
  Standard: 2,
  Completed: 3,
};

function getStageOrderForDays(
  stage: ChecklistItem['stage'],
  daysRemaining: number | null
): number {
  // Within the final 7 days, Hearing Day & Court Book execution jump to top priority
  if (daysRemaining !== null && daysRemaining <= 7) {
    const map: Record<ChecklistItem['stage'], number> = {
      'Hearing Day': 0,
      'Court Book': 1,
      'Filing & Service': 2,
      'Evidence & Subpoena': 3,
    };
    return map[stage];
  }

  // Within 8-14 days, subpoenas, evidence, and Court Book pagination lead
  if (daysRemaining !== null && daysRemaining <= 14) {
    const map: Record<ChecklistItem['stage'], number> = {
      'Filing & Service': 0,
      'Evidence & Subpoena': 1,
      'Court Book': 2,
      'Hearing Day': 3,
    };
    return map[stage];
  }

  // Standard chronological preparation order
  const map: Record<ChecklistItem['stage'], number> = {
    'Filing & Service': 0,
    'Evidence & Subpoena': 1,
    'Court Book': 2,
    'Hearing Day': 3,
  };
  return map[stage];
}

function resolveTaskPriority(
  stage: ChecklistItem['stage'],
  daysRemaining: number | null
): { priority: TaskPriority; rationale: string } {
  if (daysRemaining === null) {
    if (stage === 'Filing & Service') {
      return {
        priority: 'High',
        rationale: 'Foundational filing step — confirm dates once listed',
      };
    }
    return {
      priority: 'Standard',
      rationale: 'Set a court date to trigger deadline escalation',
    };
  }

  if (daysRemaining <= 0) {
    return {
      priority: 'Critical',
      rationale:
        daysRemaining === 0
          ? 'Hearing day today — confirm immediately'
          : 'Hearing date passed — verify orders or adjournment status',
    };
  }

  if (daysRemaining <= 7) {
    return {
      priority: 'Critical',
      rationale:
        stage === 'Hearing Day' || stage === 'Court Book'
          ? 'Final 7 days — complete before appearance'
          : 'Overdue pre-hearing step — resolve urgently',
    };
  }

  if (daysRemaining <= 14) {
    if (stage === 'Filing & Service' || stage === 'Evidence & Subpoena' || stage === 'Court Book') {
      return {
        priority: 'Critical',
        rationale:
          stage === 'Evidence & Subpoena'
            ? 'Subpoena & evidence window closing (≤14 days)'
            : 'Service & Court Book window closing (≤14 days)',
      };
    }
    return {
      priority: 'High',
      rationale: 'Schedule JP witnessing and oral rehearsal this week',
    };
  }

  if (daysRemaining <= 30) {
    if (stage === 'Filing & Service' || stage === 'Evidence & Subpoena') {
      return {
        priority: 'High',
        rationale: 'Active filing & subpoena window (≤30 days)',
      };
    }
    if (stage === 'Court Book') {
      return {
        priority: 'High',
        rationale: 'Begin consecutive pagination and exhibit indexing',
      };
    }
    return {
      priority: 'Standard',
      rationale: 'Prepare closer to hearing week',
    };
  }

  // > 30 days out
  if (stage === 'Filing & Service') {
    return {
      priority: 'High',
      rationale: 'Establish filing and service compliance early',
    };
  }
  return {
    priority: 'Standard',
    rationale: 'On track — complete ahead of evidence deadline',
  };
}

function resolveHearingPhase(daysRemaining: number | null): {
  phase: HearingPhase;
  phaseLabel: string;
  phaseGuidance: string;
} {
  if (daysRemaining === null) {
    return {
      phase: 'unscheduled',
      phaseLabel: 'Awaiting Court Date',
      phaseGuidance:
        'Enter your next mention or hearing date to automatically escalate subpoena, Court Book, and JP witnessing priorities.',
    };
  }

  if (daysRemaining < 0) {
    return {
      phase: 'past',
      phaseLabel: 'Hearing Date Elapsed',
      phaseGuidance:
        'Update this field with your next adjourned mention or final hearing date to recalculate task urgency.',
    };
  }

  if (daysRemaining === 0) {
    return {
      phase: 'hearing-day',
      phaseLabel: 'Hearing Day Today',
      phaseGuidance:
        'Arrive 20–30 minutes early with three identical paginated sets of your Court Book and your signed affidavit.',
    };
  }

  if (daysRemaining <= 7) {
    return {
      phase: 'critical-window',
      phaseLabel: 'Final Week · Critical Priority',
      phaseGuidance:
        'All remaining readiness items are escalated to Critical. Focus on JP witnessing, three printed sets, and rehearsing your 3-minute opening.',
    };
  }

  if (daysRemaining <= 14) {
    return {
      phase: 'pre-hearing-crunch',
      phaseLabel: '14-Day Evidence & Service Crunch',
      phaseGuidance:
        'Filing, subpoena, and Court Book tasks are elevated to Critical. Registry summons requests generally close 7–14 days before hearing.',
    };
  }

  if (daysRemaining <= 30) {
    return {
      phase: 'active-prep',
      phaseLabel: 'Active Pre-Hearing Preparation',
      phaseGuidance:
        'Filing, evidence, and Court Book steps are prioritised High. Lock in your chronology and witness statements now.',
    };
  }

  return {
    phase: 'early-planning',
    phaseLabel: 'Early Preparation Window',
    phaseGuidance:
      'Focus on Filing & Service fundamentals first while gathering dated originals and correspondence for your Evidence Ledger.',
  };
}

export function computeChecklistPriorities(
  checklist: ChecklistItem[],
  hearingDate: string
): HearingPrioritySummary {
  const daysRemaining = calculateDaysUntil(hearingDate);
  const { phase, phaseLabel, phaseGuidance } = resolveHearingPhase(daysRemaining);

  const prioritized: PrioritizedChecklistItem[] = checklist.map((item) => {
    if (item.completed) {
      return {
        item,
        priority: 'Completed',
        priorityRank: PRIORITY_RANK.Completed,
        stageWeight: getStageOrderForDays(item.stage, daysRemaining),
        rationale: 'Completed',
      };
    }

    const { priority, rationale } = resolveTaskPriority(item.stage, daysRemaining);
    return {
      item,
      priority,
      priorityRank: PRIORITY_RANK[priority],
      stageWeight: getStageOrderForDays(item.stage, daysRemaining),
      rationale,
    };
  });

  prioritized.sort((a, b) => {
    if (a.priorityRank !== b.priorityRank) return a.priorityRank - b.priorityRank;
    if (a.stageWeight !== b.stageWeight) return a.stageWeight - b.stageWeight;
    return a.item.label.localeCompare(b.item.label);
  });

  return {
    daysRemaining,
    phase,
    phaseLabel,
    phaseGuidance,
    items: prioritized,
    criticalCount: prioritized.filter((p) => p.priority === 'Critical').length,
    highCount: prioritized.filter((p) => p.priority === 'High').length,
    standardCount: prioritized.filter((p) => p.priority === 'Standard').length,
    completedCount: prioritized.filter((p) => p.priority === 'Completed').length,
  };
}

export function getPriorityTextClass(priority: TaskPriority): string {
  switch (priority) {
    case 'Critical':
      return 'text-red-700 font-semibold';
    case 'High':
      return 'text-amber-800 font-semibold';
    case 'Standard':
      return 'text-slate-600 font-medium';
    case 'Completed':
      return 'text-emerald-700 font-medium';
  }
}
