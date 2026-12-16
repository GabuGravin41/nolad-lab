import { Link } from 'react-router-dom';
import { ControlPipelineFlowchartSvg } from '../components/BlockDiagramSvg';
import { THEORY_MODULES, THEORY_PILLARS } from '../data/theoryModules';

export function TheoryIndexPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-10">
      {/* Header matching Nolad Foundations ethos */}
      <section className="min-w-0 overflow-x-clip rounded-xl border border-[#D8D5CC] bg-white p-4 shadow-2xs sm:p-8 space-y-5">
        <div className="max-w-3xl space-y-2.5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#B83A3A]">
            Foundations · Built Once, Linked Everywhere
          </p>
          <h1 className="font-exam text-3xl font-semibold tracking-tight text-[#1A1A1A] sm:text-4xl">
            General Theory of Mechanics &amp; Control
          </h1>
          <p className="text-sm leading-relaxed text-[#6E6B63]">
            Twelve self-contained theoretical modules shared across every physical mechanism in
            Nolad Lab. Each foundation builds from first-principles definitions and differential
            equations to block diagrams and frequency stability criteria, with direct links into
            live WebAssembly simulations as worked examples.
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#6E6B63]">
            Analysis Pipeline
          </div>
          <ControlPipelineFlowchartSvg />
        </div>
      </section>

      {/* Four Pillars */}
      <div className="space-y-10">
        {THEORY_PILLARS.map((pillar) => {
          const modules = THEORY_MODULES.filter((m) => m.pillar === pillar.id);
          return (
            <section key={pillar.id} className="space-y-4">
              <div className="border-b border-[#D8D5CC] pb-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-exam text-xl font-semibold text-[#1A1A1A]">
                    <span className="mr-2 font-code text-xs uppercase text-[#B83A3A]">
                      {pillar.order}
                    </span>
                    {pillar.title}
                  </h2>
                  <span className="font-code text-xs text-[#6E6B63]">
                    {modules.length} modules
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#6E6B63] sm:text-sm">{pillar.description}</p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {modules.map((mod) => (
                  <Link
                    key={mod.id}
                    to={`/theory/${mod.id}`}
                    className="group flex flex-col justify-between rounded-xl border border-[#D8D5CC] bg-white p-5 transition-colors hover:border-[#1A1A1A]"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-code text-[#6E6B63]">
                        <span>FOUNDATION {mod.number}</span>
                        <span>{mod.readingMin} min</span>
                      </div>
                      <h3 className="font-exam text-base font-semibold leading-snug text-[#1A1A1A] group-hover:text-[#B83A3A]">
                        {mod.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-[#6E6B63]">{mod.summary}</p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFECE4] pt-3 text-[11px] text-[#6E6B63]">
                      <span>
                        {mod.examples.length} live example{mod.examples.length === 1 ? '' : 's'}
                      </span>
                      <span className="font-medium text-[#1A1A1A] group-hover:underline">
                        Read module →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
