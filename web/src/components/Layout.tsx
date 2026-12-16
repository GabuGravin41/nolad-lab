import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  useFlagshipQueryString,
  useFlagshipUrlParamSync,
} from '../store/useFlagshipStore';
import {
  usePidParamsQueryString,
  usePidUrlParamSync,
} from '../store/usePidStore';
import {
  useParamsQueryString,
  useUrlParamSync,
} from '../store/useSystemStore';

export function NoladLogo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width="24" height="24" viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="12" cy="16" r="9" fill="none" stroke="#B83A3A" strokeWidth="2" />
        <circle cx="20" cy="16" r="9" fill="none" stroke="#1A1A1A" strokeWidth="2" />
      </svg>
      <span className="font-exam text-lg font-semibold tracking-tight text-[#1A1A1A]">
        Nolad <span className="text-[#B83A3A]">Lab</span>
      </span>
    </span>
  );
}

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const sysMatch = location.pathname.match(/^\/systems\/([^/]+)\/(lab|controls|model|problems)/);
  const activeSystemId = sysMatch?.[1] ?? 'coupled-msd';
  const activeTab = sysMatch?.[2] ?? null;
  const isLabWorkbench = activeTab === 'lab';
  const isTheoryRoute = location.pathname === '/theory' || location.pathname.startsWith('/theory/');
  const isContributeRoute = location.pathname === '/contribute';

  useUrlParamSync(activeSystemId === 'coupled-msd' && activeTab !== null);
  usePidUrlParamSync(activeSystemId === 'pid-msd' && activeTab !== null);
  useFlagshipUrlParamSync(activeSystemId === 'flagship-12dof' && activeTab !== null);

  const coupledQs = useParamsQueryString();
  const pidQs = usePidParamsQueryString();
  const flagshipQs = useFlagshipQueryString();
  const activeQueryString =
    activeSystemId === 'pid-msd'
      ? pidQs
      : activeSystemId === 'flagship-12dof'
        ? flagshipQs
        : coupledQs;

  const activeSystemLabel =
    activeSystemId === 'pid-msd'
      ? '02 · PID MSD'
      : activeSystemId === 'flagship-12dof'
        ? '03 · 12-DOF Flagship'
        : '01 · Coupled MSD';

  const subTabs = [
    { id: 'lab', label: 'Lab', to: `/systems/${activeSystemId}/lab?${activeQueryString}` },
    ...(activeSystemId === 'flagship-12dof'
      ? []
      : [
          {
            id: 'controls',
            label: 'Controls',
            to: `/systems/${activeSystemId}/controls?${activeQueryString}`,
          },
        ]),
    { id: 'model', label: 'Model', to: `/systems/${activeSystemId}/model?${activeQueryString}` },
    { id: 'problems', label: 'Problems', to: `/systems/${activeSystemId}/problems?${activeQueryString}` },
  ];

  return (
    <div
      className={
        isLabWorkbench
          ? 'min-h-screen lg:h-dvh lg:overflow-hidden flex flex-col bg-[#F8F7F2] text-[#1A1A1A]'
          : 'min-h-screen flex flex-col bg-[#F8F7F2] text-[#1A1A1A]'
      }
    >
      <header className="sticky top-0 z-40 shrink-0 border-b border-[#D8D5CC] bg-[#F8F7F2]/90 backdrop-blur">
        <div
          className={`mx-auto flex h-12 items-center gap-3 px-3 sm:gap-4 sm:px-6 ${
            isLabWorkbench ? 'max-w-[1600px]' : 'max-w-7xl'
          }`}
        >
          <Link to="/systems" className="no-underline shrink-0" aria-label="Nolad Lab Systems">
            <NoladLogo />
          </Link>

          <nav className="ml-1 flex items-center gap-1 overflow-x-auto sm:ml-2" aria-label="Primary">
            <Link
              to="/systems"
              className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors shrink-0 ${
                location.pathname === '/' || location.pathname === '/systems'
                  ? 'bg-[#EFECE4] text-[#1A1A1A]'
                  : 'text-[#6E6B63] hover:bg-[#EFECE4]/70 hover:text-[#1A1A1A]'
              }`}
            >
              Systems
            </Link>

            <Link
              to="/theory"
              className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors shrink-0 ${
                isTheoryRoute
                  ? 'bg-[#1A1A1A] text-[#F8F7F2]'
                  : 'text-[#6E6B63] hover:bg-[#EFECE4]/70 hover:text-[#1A1A1A]'
              }`}
            >
              Theory
            </Link>

            <Link
              to="/contribute"
              className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors shrink-0 ${
                isContributeRoute
                  ? 'bg-[#1A1A1A] text-[#F8F7F2]'
                  : 'text-[#6E6B63] hover:bg-[#EFECE4]/70 hover:text-[#1A1A1A]'
              }`}
            >
              Contribute
            </Link>

            {activeTab && (
              <div className="hidden items-center gap-1 md:flex">
                <span className="mx-1 text-[#D8D5CC] select-none">|</span>
                <span className="mr-1 shrink-0 rounded border border-[#D8D5CC] bg-white px-2 py-0.5 font-code text-[11px] font-medium text-[#6E6B63]">
                  {activeSystemLabel}
                </span>
                {subTabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <Link
                      key={tab.id}
                      to={tab.to}
                      className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors shrink-0 ${
                        isActive
                          ? 'bg-[#1A1A1A] text-[#F8F7F2]'
                          : 'text-[#6E6B63] hover:bg-[#EFECE4] hover:text-[#1A1A1A]'
                      }`}
                    >
                      {tab.label}
                    </Link>
                  );
                })}
              </div>
            )}
          </nav>

          <div className="ml-auto hidden items-center gap-4 text-xs text-[#6E6B63] md:flex">
            <a
              href="https://nolad-sigma.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#1A1A1A] transition-colors"
            >
              Nolad (ML) ↗
            </a>
            <a
              href="https://hausdorff-space.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#B83A3A] transition-colors font-medium"
            >
              A Hausdorff Space project ↗
            </a>
          </div>
        </div>

        {activeTab && (
          <nav
            className="flex items-center gap-1.5 overflow-x-auto border-t border-[#D8D5CC]/70 bg-[#EFECE4]/60 px-3 py-1.5 md:hidden"
            aria-label="Active System Navigation"
          >
            <span className="shrink-0 rounded border border-[#D8D5CC] bg-white px-2 py-0.5 font-code text-[10.5px] font-medium text-[#6E6B63]">
              {activeSystemLabel}
            </span>
            {subTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <Link
                  key={tab.id}
                  to={tab.to}
                  className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-[#1A1A1A] text-[#F8F7F2]'
                      : 'text-[#6E6B63] hover:bg-white hover:text-[#1A1A1A]'
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <main
        className={
          isLabWorkbench
            ? 'flex-1 min-h-0 min-w-0 flex flex-col w-full max-w-[1600px] mx-auto px-3 py-2.5 lg:overflow-hidden'
            : 'flex-1 min-w-0 mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-6'
        }
      >
        {children}
      </main>

      <footer
        className={`mt-16 border-t border-[#D8D5CC] bg-[#EFECE4]/65 ${
          isLabWorkbench ? 'lg:hidden' : ''
        }`}
      >
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 text-xs text-[#6E6B63] sm:px-6 md:grid-cols-3">
          <div className="space-y-1.5">
            <NoladLogo />
            <p className="leading-relaxed">
              Interactive Engineering Mechanics &amp; Control Systems powered by Rust + WebAssembly.
              A child project of{' '}
              <a
                href="https://hausdorff-space.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1A1A1A] underline underline-offset-2"
              >
                Hausdorff Space
              </a>
              .
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="font-semibold uppercase tracking-wider text-[#1A1A1A]">Explore</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <Link to="/systems" className="hover:text-[#1A1A1A]">
                Catalog
              </Link>
              <Link to="/theory" className="hover:text-[#1A1A1A]">
                General Theory
              </Link>
              <Link to={`/systems/coupled-msd/lab?${coupledQs}`} className="hover:text-[#1A1A1A]">
                System 01 · Coupled MSD
              </Link>
              <Link to={`/systems/pid-msd/lab?${pidQs}`} className="hover:text-[#1A1A1A]">
                System 02 · PID + Root Locus
              </Link>
              <Link to={`/systems/flagship-12dof/lab?${flagshipQs}`} className="hover:text-[#1A1A1A]">
                System 03 · 12-DOF Flagship
              </Link>
              <Link to={`/systems/${activeSystemId}/controls?${activeQueryString}`} className="hover:text-[#1A1A1A]">
                Controls Suite
              </Link>
              <Link to={`/systems/${activeSystemId}/problems?${activeQueryString}`} className="hover:text-[#1A1A1A]">
                Problems
              </Link>
              <Link to="/contribute" className="hover:text-[#1A1A1A]">
                Contribute &amp; Class Use
              </Link>
              <a
                href="https://nolad-sigma.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#1A1A1A]"
              >
                Nolad (ML) ↗
              </a>
            </div>
          </div>
          <div className="space-y-1.5">
            <p className="font-semibold uppercase tracking-wider text-[#1A1A1A]">Licences &amp; Governance</p>
            <p className="leading-relaxed">
              Source code: PolyForm Noncommercial 1.0.0. Derivations &amp; problems: CC BY-NC-ND 4.0.{' '}
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              <Link to="/terms" className="text-[#1A1A1A] underline underline-offset-2">
                Terms
              </Link>
              <Link to="/privacy" className="text-[#1A1A1A] underline underline-offset-2">
                Privacy
              </Link>
              <a
                href="https://github.com/GabuGravin41/nolad-lab"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1A1A1A] underline underline-offset-2"
              >
                GitHub ↗
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
