import { Link } from 'react-router-dom';

export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="border-b border-[#D8D5CC] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6B63]">
          <span className="font-semibold uppercase tracking-wider text-[#B83A3A]">
            Governance &amp; Legal Terms
          </span>
          <Link to="/systems" className="underline underline-offset-2 hover:text-[#1A1A1A]">
            ← Back to Catalog
          </Link>
        </div>
        <h1 className="mt-2 font-serif text-3xl font-bold text-[#1A1A1A]">
          Terms of Use &amp; Licensing
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#6E6B63]">
          Nolad Lab is maintained under Hausdorff Space as an educational platform for engineering
          mechanics and control systems. Source code is publicly inspectable for study and research
          under noncommercial terms, while written material and platform branding carry stricter
          redistribution boundaries.
        </p>
      </div>

      <section className="rounded border border-[#D8D5CC] bg-[#FFFFFF] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-lg font-bold text-[#1A1A1A]">
            1. Software Source Code — PolyForm Noncommercial License 1.0.0
          </h2>
          <span className="rounded bg-[#EFECE4] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1A1A1A]">
            engine/ · web/src/
          </span>
        </div>
        <p className="text-sm leading-relaxed text-[#1A1A1A]">
          The Rust/WebAssembly numerical engine, Canvas 2D drawing primitives, SVG plot components,
          and React application source code are licensed under the{' '}
          <a
            href="https://polyformproject.org/licenses/noncommercial/1.0.0"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#3B6E8C] underline underline-offset-2"
          >
            PolyForm Noncommercial License 1.0.0
          </a>
          .
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#6E6B63]">
          <li>
            <strong className="text-[#1A1A1A]">Permitted uses:</strong> Personal study, university
            lecture demonstrations, undergraduate/graduate coursework, noncommercial research, and
            hobbyist experimentation.
          </li>
          <li>
            <strong className="text-[#1A1A1A]">Prohibited uses:</strong> Any direct or indirect
            commercial purpose, including paid SaaS hosting, paywalled tutoring platforms,
            proprietary software bundling, or commercial redistribution without a separate written
            licence.
          </li>
          <li>
            <strong className="text-[#1A1A1A]">Modifications &amp; attribution:</strong> Modified
            files must carry a clear notice documenting changes made to the original source, and
            copies must retain the repository <code className="font-mono">LICENSE</code> file.
          </li>
        </ul>
      </section>

      <section className="rounded border border-[#D8D5CC] bg-[#FFFFFF] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-lg font-bold text-[#1A1A1A]">
            2. Theory, Problems &amp; Schematics — CC BY-NC-ND 4.0
          </h2>
          <span className="rounded bg-[#EFECE4] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1A1A1A]">
            Content
          </span>
        </div>
        <p className="text-sm leading-relaxed text-[#1A1A1A]">
          Written mathematical derivations, problem sets, worked solutions, and schematic figures are
          published under{' '}
          <a
            href="https://creativecommons.org/licenses/by-nc-nd/4.0/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#3B6E8C] underline underline-offset-2"
          >
            Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0)
          </a>
          .
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#6E6B63]">
          <li>
            You may share and link these pages in academic syllabi, study groups, and reference notes
            with clear credit to Nolad Lab / Hausdorff Space.
          </li>
          <li>
            You may not publish commercial textbooks or paid courses using this text, nor
            redistribute altered versions as a separate competing platform.
          </li>
        </ul>
      </section>

      <section className="rounded border border-[#D8D5CC] bg-[#FFFFFF] p-5 space-y-3">
        <h2 className="font-serif text-lg font-bold text-[#1A1A1A]">
          3. Brand Identity &amp; Non-Mirroring Rule
        </h2>
        <p className="text-sm leading-relaxed text-[#1A1A1A]">
          The names <strong>Hausdorff Space</strong>, <strong>Nolad</strong>,{' '}
          <strong>Nothing Lost After Deadline</strong>, and <strong>Nolad Lab</strong>, together
          with their logos, domain names, and site presentation, are excluded from the copyright
          grants above.
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#6E6B63]">
          <li>
            Contributors may fork the GitHub repository to test changes, fix bugs, or submit pull
            requests back to the official codebase.
          </li>
          <li>
            Forks may not be hosted as public verbatim mirrors or clone deployments using the
            Nolad Lab, Nolad, or Hausdorff Space branding.
          </li>
        </ul>
      </section>

      <section className="rounded border border-[#D8D5CC] bg-[#EFECE4]/50 p-5 space-y-2 text-sm text-[#6E6B63]">
        <h2 className="font-serif text-base font-bold text-[#1A1A1A]">
          4. Educational Disclaimer &amp; Contact
        </h2>
        <p className="leading-relaxed">
          Numerical integrators (RK4), eigenvalues, and stability margins are provided as-is for
          engineering study and visualization. Do not rely on this simulator alone for safety-critical
          hardware certification.
        </p>
        <p>
          For permissions, commercial enquiries, or bug reports:{' '}
          <a
            href="mailto:hausdorffspace2@gmail.com"
            className="font-medium text-[#1A1A1A] underline underline-offset-2"
          >
            hausdorffspace2@gmail.com
          </a>{' '}
          or{' '}
          <a
            href="mailto:daltonomondi588@gmail.com"
            className="font-medium text-[#1A1A1A] underline underline-offset-2"
          >
            daltonomondi588@gmail.com
          </a>
          .
        </p>
      </section>
    </div>
  );
}
