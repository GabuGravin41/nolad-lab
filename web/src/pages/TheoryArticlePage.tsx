import { Link, Navigate, useParams } from 'react-router-dom';
import { DeepPlaceKeeper, DepthControls } from '../components/DeepSection';
import { THEORY_MODULES, THEORY_PILLARS, getTheoryModule } from '../data/theoryModules';

export function TheoryArticlePage() {
  const { topicId } = useParams<{ topicId: string }>();
  const mod = getTheoryModule(topicId);

  if (!mod) {
    return <Navigate to="/theory" replace />;
  }

  const idx = THEORY_MODULES.findIndex((m) => m.id === mod.id);
  const prevMod = idx > 0 ? THEORY_MODULES[idx - 1] : null;
  const nextMod = idx < THEORY_MODULES.length - 1 ? THEORY_MODULES[idx + 1] : null;
  const pillar = THEORY_PILLARS.find((p) => p.id === mod.pillar);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <DeepPlaceKeeper />

      {/* Top breadcrumb & depth controls */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#D8D5CC] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6B63]">
            <Link to="/theory" className="underline underline-offset-2 hover:text-[#1A1A1A]">
              ← General Theory
            </Link>
            <span>·</span>
            <span className="font-code uppercase">
              {pillar?.order} · Foundation {mod.number}
            </span>
            <span>·</span>
            <span>{mod.readingMin} min</span>
          </div>
          <h1 className="font-exam text-2xl font-semibold text-[#1A1A1A] sm:text-3xl">
            {mod.title}
          </h1>
          <p className="text-sm leading-relaxed text-[#6E6B63]">{mod.summary}</p>
        </div>

        <DepthControls />
      </div>

      {/* Main content */}
      <article className="min-w-0 overflow-x-clip rounded-xl border border-[#D8D5CC] bg-white p-4 shadow-2xs sm:p-8">
        {mod.renderContent()}
      </article>

      {/* Simulator Examples & Systems using this Foundation */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[#D8D5CC] bg-white p-5 space-y-3">
          <h2 className="font-exam text-base font-semibold text-[#1A1A1A]">
            Worked Simulator Examples
          </h2>
          <div className="space-y-2.5">
            {mod.examples.map((ex) => (
              <Link
                key={ex.label}
                to={ex.to}
                className="block rounded-lg border border-[#D8D5CC] bg-[#F8F7F2] p-3 transition-colors hover:border-[#1A1A1A]"
              >
                <div className="text-xs font-semibold text-[#B83A3A]">{ex.label} →</div>
                <div className="mt-0.5 text-xs text-[#6E6B63]">{ex.description}</div>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#D8D5CC] bg-[#EFECE4]/55 p-5 space-y-3">
          <h2 className="font-exam text-base font-semibold text-[#1A1A1A]">
            Applied Inside System Models
          </h2>
          <p className="text-xs leading-relaxed text-[#6E6B63]">
            Inspect how these general definitions specialize onto exact mechanical coordinates,
            matrices, and block diagrams for each canonical mechanism:
          </p>
          <div className="flex flex-wrap gap-2">
            {mod.usedInSystems.map((sys) => (
              <Link
                key={sys.id + sys.to}
                to={sys.to}
                className="rounded border border-[#D8D5CC] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                {sys.label} →
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Previous / Next Module Navigation */}
      <nav className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D8D5CC] pt-4 text-xs">
        {prevMod ? (
          <Link
            to={`/theory/${prevMod.id}`}
            className="rounded-md border border-[#D8D5CC] bg-white px-3 py-2 text-[#1A1A1A] hover:border-[#1A1A1A]"
          >
            ← {prevMod.number}. {prevMod.title}
          </Link>
        ) : (
          <span />
        )}
        {nextMod ? (
          <Link
            to={`/theory/${nextMod.id}`}
            className="rounded-md border border-[#D8D5CC] bg-white px-3 py-2 text-[#1A1A1A] hover:border-[#1A1A1A]"
          >
            {nextMod.number}. {nextMod.title} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
