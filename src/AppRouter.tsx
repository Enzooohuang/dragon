import { Routes, Route } from 'react-router-dom';
import App from './App';
import LandingPage from './landingPage/LandingPage';
import Workspace from './components/Workspace';

function AppRouter(): JSX.Element {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/app" element={<App />} />
      <Route path="/workspace" element={<Workspace />} />
    </Routes>
  );
}

export default AppRouter;
