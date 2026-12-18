import {
  Building2,
  Compass,
  Database,
  Globe,
  Megaphone,
  Shield,
  SlidersHorizontal,
  UserPlus,
  Workflow,
} from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';
import {
  ROADMAP_ROW_ONE,
  ROADMAP_ROW_TWO,
  type RoadmapIconKey,
  type RoadmapMilestone,
} from '@/config/roadmap';

function MilestoneIcon({ icon }: { icon: RoadmapIconKey }) {
  const cls = 'h-4 w-4 text-[#6B3FD6] dark:text-purple-300';
  switch (icon) {
    case 'compass':
      return <Compass className={cls} aria-hidden="true" />;
    case 'shield':
      return <Shield className={cls} aria-hidden="true" />;
    case 'database':
      return <Database className={cls} aria-hidden="true" />;
    case 'user-plus':
      return <UserPlus className={cls} aria-hidden="true" />;
    case 'megaphone':
      return <Megaphone className={cls} aria-hidden="true" />;
    case 'building':
      return <Building2 className={cls} aria-hidden="true" />;
    case 'globe':
      return <Globe className={cls} aria-hidden="true" />;
    case 'sliders':
      return <SlidersHorizontal className={cls} aria-hidden="true" />;
    case 'workflow':
      return <Workflow className={cls} aria-hidden="true" />;
  }
}

function RoadmapCard({
  milestone,
  hiddenFromScreenReader = false,
}: {
  milestone: RoadmapMilestone;
  hiddenFromScreenReader?: boolean;
}) {
  return (
    <article
      aria-hidden={hiddenFromScreenReader}
      className="flex w-[310px] shrink-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:w-[350px]"
    >
      <div>
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#F5F1FA]/80 dark:bg-[#6B3FD6]/25">
          <MilestoneIcon icon={milestone.icon} />
        </span>

        <h3 className="mt-3 text-base font-bold text-[#252238] dark:text-white">
          {milestone.title}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {milestone.description}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
        {milestone.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-md bg-[#F5F1FA]/60 px-2 py-0.5 text-[11px] font-medium text-[#5831B8] dark:bg-[#6B3FD6]/20 dark:text-purple-200"
          >
            {tag}
          </span>
        ))}
      </div>
    </article>
  );
}

export function ProductRoadmapMarquee() {
  const rowOneLoop = [...ROADMAP_ROW_ONE, ...ROADMAP_ROW_ONE];
  const rowTwoLoop = [...ROADMAP_ROW_TWO, ...ROADMAP_ROW_TWO];

  return (
    <section
      id="roadmap"
      aria-label="Product development roadmap"
      className="overflow-hidden border-b border-slate-200 bg-[#F5F1FA]/35 py-16 dark:border-slate-800 dark:bg-slate-900/60 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-[#252238] dark:text-white sm:text-4xl">
            Building Yajamaan.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-200">
            From a strong SaaS foundation to an intelligent, connected CRM platform. Follow our
            product development journey.
          </p>
        </Reveal>
      </div>

      {/* Dual-direction continuous marquee rows */}
      <div className="marquee-container relative mt-12 space-y-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#FAF9FC] to-transparent dark:from-slate-950 sm:w-24"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#FAF9FC] to-transparent dark:from-slate-950 sm:w-24"
        />

        {/* Row 1: Right to Left (~70s) */}
        <div className="overflow-hidden">
          <div className="animate-roadmap-left flex w-max gap-5 pr-5">
            {rowOneLoop.map((milestone, idx) => (
              <MilestoneIconCardWrapper
                key={`row1-${milestone.title}-${idx}`}
                milestone={milestone}
                hidden={idx >= ROADMAP_ROW_ONE.length}
              />
            ))}
          </div>
        </div>

        {/* Row 2: Left to Right (~80s) */}
        <div className="overflow-hidden">
          <div className="animate-roadmap-right flex w-max gap-5 pr-5">
            {rowTwoLoop.map((milestone, idx) => (
              <MilestoneIconCardWrapper
                key={`row2-${milestone.title}-${idx}`}
                milestone={milestone}
                hidden={idx >= ROADMAP_ROW_TWO.length}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function MilestoneIconCardWrapper({
  milestone,
  hidden,
}: {
  milestone: RoadmapMilestone;
  hidden: boolean;
}) {
  return <RoadmapCard milestone={milestone} hiddenFromScreenReader={hidden} />;
}

