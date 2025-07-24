import { Routes, Route } from 'react-router-dom';
import App from './App';
import Workspace from './components/Workspace';
import { AuthProvider } from './AuthContext';
import LoginPage from './authPages/LoginPage';
import SignupPage from './authPages/SignupPage';
import YjsCollaborationDemo from './components/YjsCollaborationDemo';

function AppRouter(): JSX.Element {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/workspace" element={<Workspace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/yjs-demo" element={<YjsCollaborationDemo />} />
      </Routes>
    </AuthProvider>
  );
}

export default AppRouter;
