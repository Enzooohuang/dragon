import logo from '../assets/logo.svg';
import { useNavigate } from 'react-router-dom';
import { useState, ChangeEvent, useEffect } from 'react';
import { useAuth } from '../AuthContext';
import { AuthStatusType } from '../enums/AuthStatusType';

import axios from 'axios';

interface PDFResponse {
  [key: string]: any;
}

const LandingPage = (): JSX.Element => {
  const navigate = useNavigate();
  const { status, user, logout } = useAuth();
  const [isUploading, setIsUploading] = useState<boolean>(false);

  // useEffect(() => {
  //   if (status === AuthStatusType.AUTHENTICATED) {
  //     navigate('/workspace');
  //   }
  // }, [status, navigate]);

  if (status === AuthStatusType.CHECKING) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  const handleFileUpload = async (
    event: ChangeEvent<HTMLInputElement>,
  ): Promise<void> => {
    const file = event.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('filename', file.name);
      formData.append('pdfFile', file);

      try {
        const response = await axios.post<PDFResponse>(
          'http://127.0.0.1:8000/pdf-converter-api/convert-pdf-to-md/',
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          },
        );
        console.log('PDF Response:', response.data);
        navigate('/workspace', {
          state: { filename: file.name, pdfResponse: response.data },
        });
      } catch (error) {
        console.error('Error uploading PDF:', error);
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="p-4 bg-white shadow-md">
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

      <main className="flex-1 p-8 max-w-7xl mx-auto w-full">
        <section className="mb-8 p-8 bg-white">
          <h2 className="text-xl font-semibold mb-4">Welcome to DragOn!</h2>
          <p className="text-gray-700 mb-8">
            A No-code Authoring Tool for Human-AI Coworking
          </p>

          <div className="flex gap-4 flex-wrap">
            <div>
              <input
                type="file"
                accept=".pdf"
                onChange={handleFileUpload}
                className="hidden"
                id="pdf-upload"
              />
              <label
                htmlFor="pdf-upload"
                className={`
                  px-8 py-4 text-lg font-medium text-white
                  bg-black rounded-lg cursor-pointer
                  transition-all duration-200 ease-in-out
                  shadow-md hover:bg-gray-800 hover:-translate-y-0.5
                  hover:shadow-lg inline-block
                  ${
                    isUploading
                      ? 'bg-gray-400 cursor-not-allowed transform-none'
                      : ''
                  }
                `}
              >
                {isUploading ? 'Uploading...' : 'Upload PDF'}
              </label>
            </div>

            <button
              type="button"
              onClick={() => navigate('/workspace')}
              className="
                px-8 py-4 text-lg font-medium text-white
                bg-black rounded-lg cursor-pointer
                transition-all duration-200 ease-in-out
                shadow-md hover:bg-gray-800 hover:-translate-y-0.5
                hover:shadow-lg
              "
            >
              Go to Workspace
            </button>
          </div>
        </section>

        {/* <section className="mb-8 p-8 bg-white rounded-lg shadow-sm">
          <h2 className="text-xl font-semibold mb-4">Features</h2>
          <p className="text-gray-700">Highlight your main features here.</p>
        </section>

        <section className="mb-8 p-8 bg-white rounded-lg shadow-sm">
          <h2 className="text-xl font-semibold mb-4">How It Works</h2>
          <p className="text-gray-700">
            Explain your product or service workflow.
          </p>
        </section>

        <section className="mb-8 p-8 bg-white rounded-lg shadow-sm">
          <h2 className="text-xl font-semibold mb-4">Get Started</h2>
          <p className="text-gray-700">
            Call to action section for user engagement.
          </p>
        </section> */}
      </main>

      <footer className="p-4 bg-gray-100 mt-auto text-center">
        <p className="text-gray-600">© 2025 DragOn. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default LandingPage;
