import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const navigate = useNavigate();
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (file && file.type === 'application/pdf') {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('pdfFile', file);

      try {
        const response = await axios.post(
          'http://127.0.0.1:8000/pdf-converter-api/convert-pdf-to-text/',
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          }
        );
        console.log('PDF Response:', response.data);
        navigate('/workspace', { state: { pdfResponse: response.data } });
      } catch (error) {
        console.error('Error uploading PDF:', error);
      } finally {
        setIsUploading(false);
      }
    }
  };

  return (
    <div className='landing-page'>
      <div className='upload-section'>
        <input
          type="file"
          accept=".pdf"
          onChange={handleFileUpload}
          style={{ display: 'none' }}
          id="pdf-upload"
        />
        <label htmlFor="pdf-upload" className='upload-button'>
          {isUploading ? 'Uploading...' : 'Upload PDF'}
        </label>
        <button
          className='start-button'
          onClick={() => navigate('/workspace')}
        >
          Start Writing
        </button>
      </div>
    </div>
  );
}

export default App;
