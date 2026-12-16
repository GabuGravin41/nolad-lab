import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { CatalogPage } from './pages/CatalogPage';
import { LabPage } from './pages/LabPage';
import { ControlsPage } from './pages/ControlsPage';
import { TheoryPage } from './pages/TheoryPage';
import { ProblemsPage } from './pages/ProblemsPage';

export function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/systems" element={<CatalogPage />} />
          <Route path="/systems/coupled-msd/lab" element={<LabPage />} />
          <Route path="/systems/coupled-msd/controls" element={<ControlsPage />} />
          <Route path="/systems/coupled-msd/theory" element={<TheoryPage />} />
          <Route path="/systems/coupled-msd/problems" element={<ProblemsPage />} />
          <Route path="*" element={<Navigate to="/systems" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
