import { Routes, Route } from 'react-router-dom';
import App from './App';
import Workspace from './components/Workspace';

function AppRouter(): JSX.Element {
  return (
    <Routes>
      <Route path="/" element={<App />} />
      <Route path="/workspace" element={<Workspace />} />
    </Routes>
  );
}

export default AppRouter; 