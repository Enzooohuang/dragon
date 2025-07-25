import React from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo.svg';
import { UnauthorizedReasons } from '../enums/UnauthorizedReasons';

interface UnauthorizedAccessProps {
  reason: UnauthorizedReasons;
  documentTitle?: string;
}

function UnauthorizedAccess({
  reason,
  documentTitle = 'this document',
}: UnauthorizedAccessProps): JSX.Element {
  const navigate = useNavigate();

  const handleSignIn = () => {
    // Redirect to login with current URL as return path
    const currentPath = window.location.pathname + window.location.hash;
    navigate(`/login?redirect=${encodeURIComponent(currentPath)}`);
  };

  const handleGoHome = () => {
    navigate('/');
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 p-8">
      <div className="text-center max-w-md bg-white p-12 rounded-xl shadow-lg">
        <img
          src={logo}
          alt="Dragon Logo"
          className="w-30 h-auto mb-8 mx-auto"
        />

        <div>
          {reason === UnauthorizedReasons.NOT_SIGNED_IN ? (
            <>
              <h1 className="text-2xl font-semibold text-gray-900 mb-2">
                Sign in required
              </h1>
              <p className="text-base text-gray-600 mb-8 leading-relaxed">
                You need to sign in to access {documentTitle}.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                <button
                  className="bg-black text-white border-none py-3 px-6 rounded-lg text-base font-medium cursor-pointer transition-colors hover:bg-gray-800"
                  onClick={handleSignIn}
                >
                  Sign In
                </button>
                <button
                  className="bg-transparent text-gray-600 border border-gray-300 py-3 px-6 rounded-lg text-base font-medium cursor-pointer transition-all hover:bg-gray-50 hover:text-gray-700 hover:border-gray-400"
                  onClick={handleGoHome}
                >
                  Go Home
                </button>
              </div>
            </>
          ) : reason === UnauthorizedReasons.NO_PERMISSION ? (
            <>
              <h1 className="text-2xl font-semibold text-gray-900 mb-2">
                Access denied
              </h1>
              <p className="text-base text-gray-600 mb-8 leading-relaxed">
                You don't have permission to view {documentTitle}.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                <button
                  className="bg-transparent text-gray-600 border border-gray-300 py-3 px-6 rounded-lg text-base font-medium cursor-pointer transition-all hover:bg-gray-50 hover:text-gray-700 hover:border-gray-400"
                  onClick={handleGoHome}
                >
                  Go Home
                </button>
              </div>
            </>
          ) : (
            <></>
          )}
        </div>
      </div>
    </div>
  );
}

export default UnauthorizedAccess;
