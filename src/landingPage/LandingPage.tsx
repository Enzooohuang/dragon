import logo from '../assets/logo.svg';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { AuthStatusType } from '../enums/AuthStatusType';
import UnauthenticatedView from '../components/UnauthenticatedView';
import FileDashboard from '../components/FileDashboard';

const LandingPage = (): JSX.Element => {
  const navigate = useNavigate();
  const { status, user, logout } = useAuth();

  if (status === AuthStatusType.CHECKING) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <header className="p-4 bg-white shadow-md relative z-10">
        <div className="max-w-7xl mx-auto w-full flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img src={logo} alt="Logo" className="h-8 w-auto" />
          </div>

          <div className="flex gap-4">
            {status === AuthStatusType.AUTHENTICATED && user ? (
              <>
                <span className="px-4 py-2 text-gray-600 font-medium">
                  Welcome, {user.username || user.email}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="
                    px-4 py-2 text-black font-medium
                    border border-black rounded-lg
                    transition-all duration-200 ease-in-out
                    hover:bg-gray-50
                  "
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="
                    px-4 py-2 text-black font-medium
                    border border-black rounded-lg
                    transition-all duration-200 ease-in-out
                    hover:bg-gray-50
                  "
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/signup')}
                  className="
                    px-4 py-2 text-white font-medium
                    bg-black rounded-lg
                    transition-all duration-200 ease-in-out
                    hover:bg-gray-800
                  "
                >
                  Sign up
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Conditional rendering based on authentication status */}
      {status === AuthStatusType.AUTHENTICATED ? (
        <FileDashboard />
      ) : (
        <UnauthenticatedView />
      )}

      {/* Only show footer for unauthenticated users */}
      {status === AuthStatusType.UNAUTHENTICATED && (
        <footer className="p-4 bg-gray-100 mt-auto text-center">
          <p className="text-gray-600">© 2025 DragOn. All rights reserved.</p>
        </footer>
      )}
    </div>
  );
};

export default LandingPage;
