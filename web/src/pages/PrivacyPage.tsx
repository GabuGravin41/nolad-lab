import { Link } from 'react-router-dom';

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="border-b border-[#D8D5CC] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6B63]">
          <span className="font-semibold uppercase tracking-wider text-[#3B6E8C]">
            Privacy Notice
          </span>
          <Link to="/systems" className="underline underline-offset-2 hover:text-[#1A1A1A]">
            ← Back to Catalog
          </Link>
        </div>
        <h1 className="mt-2 font-serif text-3xl font-bold text-[#1A1A1A]">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#6E6B63]">
          Nolad Lab runs as a client-side static web application. No user accounts, advertising
          trackers, behavioural telemetry, or remote physics servers are used.
        </p>
      </div>

      <section className="rounded border border-[#D8D5CC] bg-[#FFFFFF] p-5 space-y-2.5 text-sm text-[#1A1A1A]">
        <h2 className="font-serif text-lg font-bold">1. Client-Side Computation</h2>
        <p className="leading-relaxed text-[#6E6B63]">
          All numerical simulations (RK4 state integration, eigenvalue computation, Bode/Nyquist
          frequency sweeps, Root Locus sweeps, and worked-problem answer verification) execute
          locally inside your browser via Rust compiled to WebAssembly (WASM). Slider values, mouse
          interactions, and entered numerical answers stay in memory on your device and are never
          transmitted to a Nolad Lab backend.
        </p>
      </section>

      <section className="rounded border border-[#D8D5CC] bg-[#FFFFFF] p-5 space-y-2.5 text-sm text-[#1A1A1A]">
        <h2 className="font-serif text-lg font-bold">2. URL Query Parameters &amp; Cookies</h2>
        <p className="leading-relaxed text-[#6E6B63]">
          Active model parameters (for example{' '}
          <code className="font-mono text-[#1A1A1A]">?m=1&amp;k=12&amp;kp=18</code>) are reflected
          in the browser address bar so a mechanical setup or control problem can be bookmarked or
          shared as a link. Nolad Lab does not set tracking cookies or third-party analytics scripts.
        </p>
      </section>

      <section className="rounded border border-[#D8D5CC] bg-[#FFFFFF] p-5 space-y-2.5 text-sm text-[#1A1A1A]">
        <h2 className="font-serif text-lg font-bold">3. Static Hosting &amp; External Links</h2>
        <p className="leading-relaxed text-[#6E6B63]">
          Compiled static files are served through Vercel. Like any standard web host, the edge CDN
          processes standard HTTP request metadata (IP address, request path, user-agent string) in
          accordance with{' '}
          <a
            href="https://vercel.com/legal/privacy-policy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#3B6E8C] underline underline-offset-2"
          >
            Vercel&apos;s Privacy Policy
          </a>{' '}
          for security and delivery reliability. External links to Hausdorff Space, Nolad, or
          GitHub are governed by the respective destination policies.
        </p>
      </section>

      <section className="rounded border border-[#D8D5CC] bg-[#EFECE4]/50 p-5 space-y-2 text-sm text-[#6E6B63]">
        <h2 className="font-serif text-base font-bold text-[#1A1A1A]">4. Contact</h2>
        <p>
          Questions about data handling or privacy can be directed to{' '}
          <a
            href="mailto:hausdorffspace2@gmail.com"
            className="font-medium text-[#1A1A1A] underline underline-offset-2"
          >
            hausdorffspace2@gmail.com
          </a>
          .
        </p>
      </section>
    </div>
  );
}
