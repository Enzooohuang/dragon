import React, { useState, useRef, useEffect } from 'react';
import { PermissionType } from '../enums/PermissionType';
import { apiUrl } from '../config';

interface ShareDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  documentId: string;
  documentTitle: string;
}

function ShareDropdown({ isOpen, onClose, documentId, documentTitle }: ShareDropdownProps): JSX.Element | null {
  const [email, setEmail] = useState('');
  const [permission, setPermission] = useState<PermissionType>(PermissionType.VIEW);
  const [isSharing, setIsSharing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleShare = async () => {
    if (!email.trim()) {
      setError('Please enter an email address');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setIsSharing(true);
    setError('');

    try {
      const response = await fetch(apiUrl(`/api/documents/${documentId}/share/`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          email: email.trim(),
          permission,
          message: message.trim()
        }),
      });

      if (response.ok) {
        await response.json();
        setEmail('');
        setMessage('');
        setError('');
        alert(`Document shared successfully with ${email}`);
        onClose();
      } else {
        const errorData = await response.json().catch(() => ({}));
        setError(errorData.error || 'Failed to share document');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setIsSharing(false);
    }
  };

  const resetForm = () => {
    setEmail('');
    setMessage('');
    setError('');
    setPermission(PermissionType.VIEW);
  };

  const handleClose = () => {
    if (!isSharing) {
      resetForm();
      onClose();
    }
  };

  return (
    <div 
      ref={dropdownRef}
      className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50"
    >
      <div className="p-4">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-semibold text-gray-900">Share Document</h3>
          <button
            onClick={handleClose}
            disabled={isSharing}
            className="text-gray-400 hover:text-gray-600 disabled:opacity-50"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <p className="text-sm text-gray-600 mb-4">
          Share "{documentTitle}" with others
        </p>

        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email address"
              disabled={isSharing}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent disabled:bg-gray-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Permission
            </label>
            <select
              value={permission}
              onChange={(e) => setPermission(e.target.value as PermissionType)}
              disabled={isSharing}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent disabled:bg-gray-100"
            >
              <option value={PermissionType.VIEW}>Can view</option>
              <option value={PermissionType.EDIT}>Can edit</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Message (optional)
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Add a message..."
              rows={2}
              disabled={isSharing}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent disabled:bg-gray-100 resize-none"
            />
          </div>

          {error && (
            <div className="text-red-600 text-sm bg-red-50 p-2 rounded-md">
              {error}
            </div>
          )}
        </div>

        <div className="flex justify-end space-x-2 mt-4 pt-3 border-t border-gray-100">
          <button
            onClick={handleClose}
            disabled={isSharing}
            className="px-3 py-2 text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md font-medium disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleShare}
            disabled={isSharing}
            className="px-3 py-2 text-sm bg-black text-white hover:bg-gray-800 rounded-md font-medium disabled:opacity-50 flex items-center"
          >
            {isSharing ? (
              <>
                <svg className="animate-spin -ml-1 mr-1 h-3 w-3 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Sharing...
              </>
            ) : (
              'Share'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ShareDropdown;
