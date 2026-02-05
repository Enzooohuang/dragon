import React, { useState, ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import uploadIcon from '../assets/uploadfile.svg';
import { apiUrl } from '../config';

interface PDFResponse {
  [key: string]: any;
}

const UnauthenticatedView: React.FC = () => {
  const navigate = useNavigate();
  const [isUploading, setIsUploading] = useState<boolean>(false);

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
          apiUrl('/pdf-converter-api/convert-pdf-to-md/'),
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
    <main className="flex-1 p-8 max-w-7xl mx-auto w-full">
      <section className="mb-8 p-8 bg-white">
        <h2 className="text-xl font-semibold mb-4">Welcome to DragOn!</h2>
        <p className="text-gray-700 mb-8">
          A No-code Authoring Tool for Human-AI Coworking
        </p>
        <p className="text-gray-600 text-lg leading-relaxed mb-8 max-w-2xl">
          Log in or sign up to unlock the full power of DragOn!
        </p>
      </section>
    </main>
  );
};

export default UnauthenticatedView;
