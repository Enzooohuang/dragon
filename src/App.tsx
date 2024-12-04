import { useNavigate } from 'react-router-dom';
import { useState, ChangeEvent } from 'react';
import axios from 'axios';
import './App.css';

interface PDFResponse {
  // Add specific response type properties here based on your API response
  [key: string]: any;
}

function App(): JSX.Element {
  const navigate = useNavigate();
  const [isUploading, setIsUploading] = useState<boolean>(false);

  const handleFileUpload = async (
    event: ChangeEvent<HTMLInputElement>,
  ): Promise<void> => {
    console.log('event', event);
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

  return (
    <div className="h-screen flex justify-center items-center bg-gray-50">
      <div className="flex flex-col gap-5 items-center">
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
              bg-green-500 rounded-lg cursor-pointer
              transition-all duration-200 ease-in-out
              shadow-md hover:bg-green-600 hover:-translate-y-0.5
              hover:shadow-lg ${
                isUploading
                  ? 'bg-gray-500 cursor-not-allowed transform-none'
                  : ''
              }
            `}
          >
            {isUploading ? 'Uploading...' : 'Upload PDF'}
          </label>
        </div>
        <div>
          <button
            type="button"
            onClick={() => navigate('/workspace')}
            className="
              px-8 py-4 text-lg font-medium text-white
              bg-green-500 rounded-lg cursor-pointer
              transition-all duration-200 ease-in-out
              shadow-md hover:bg-green-600 hover:-translate-y-0.5
              hover:shadow-lg
            "
          >
            Go to Workspace
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
