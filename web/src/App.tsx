import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { CatalogPage } from './pages/CatalogPage';
import { ContributePage } from './pages/ContributePage';
import { ControlsPage } from './pages/ControlsPage';
import { FlagshipLabPage } from './pages/FlagshipLabPage';
import { FlagshipModelPage } from './pages/FlagshipModelPage';
import { FlagshipProblemsPage } from './pages/FlagshipProblemsPage';
import { LabPage } from './pages/LabPage';
import { PidControlsPage } from './pages/PidControlsPage';
import { PidLabPage } from './pages/PidLabPage';
import { PidProblemsPage } from './pages/PidProblemsPage';
import { PidTheoryPage } from './pages/PidTheoryPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ProblemsPage } from './pages/ProblemsPage';
import { TermsPage } from './pages/TermsPage';
import { TheoryArticlePage } from './pages/TheoryArticlePage';
import { TheoryIndexPage } from './pages/TheoryIndexPage';
import { TheoryPage } from './pages/TheoryPage';

export function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/systems" element={<CatalogPage />} />

          {/* Global General Theory Curriculum (Nolad Foundations model) */}
          <Route path="/theory" element={<TheoryIndexPage />} />
          <Route path="/theory/:topicId" element={<TheoryArticlePage />} />

          {/* System 01: 2-DOF Coupled MSD */}
          <Route path="/systems/coupled-msd/lab" element={<LabPage />} />
          <Route path="/systems/coupled-msd/controls" element={<ControlsPage />} />
          <Route path="/systems/coupled-msd/model" element={<TheoryPage />} />
          <Route
            path="/systems/coupled-msd/theory"
            element={<Navigate to="/systems/coupled-msd/model" replace />}
          />
          <Route path="/systems/coupled-msd/problems" element={<ProblemsPage />} />

          {/* System 02: 1-DOF MSD + PID + Root Locus */}
          <Route path="/systems/pid-msd/lab" element={<PidLabPage />} />
          <Route path="/systems/pid-msd/controls" element={<PidControlsPage />} />
          <Route path="/systems/pid-msd/model" element={<PidTheoryPage />} />
          <Route
            path="/systems/pid-msd/theory"
            element={<Navigate to="/systems/pid-msd/model" replace />}
          />
          <Route path="/systems/pid-msd/problems" element={<PidProblemsPage />} />

          {/* System 03: Flagship 12-DOF Mechanism */}
          <Route path="/systems/flagship-12dof/lab" element={<FlagshipLabPage />} />
          <Route path="/systems/flagship-12dof/model" element={<FlagshipModelPage />} />
          <Route path="/systems/flagship-12dof/problems" element={<FlagshipProblemsPage />} />
          <Route
            path="/systems/flagship-12dof/controls"
            element={<Navigate to="/systems/flagship-12dof/model" replace />}
          />
          <Route
            path="/systems/flagship-12dof/theory"
            element={<Navigate to="/systems/flagship-12dof/model" replace />}
          />

          {/* Collaboration & Legal */}
          <Route path="/contribute" element={<ContributePage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />

          <Route path="*" element={<Navigate to="/systems" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
