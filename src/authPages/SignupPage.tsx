import React, { useState } from 'react';
import { useAuth } from '../AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import logo from '../assets/logo.svg';

const SignupPage = () => {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      alert('Passwords do not match');
      return;
    }
    try {
      await signup({ email, password, username });
      navigate('/');
    } catch {
      alert('Signup failed');
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-gray-50">
      <div className="flex flex-col items-center w-full max-w-md bg-white rounded-xl shadow-lg p-8 border border-gray-200 mt-10">
        <Link to="/">
          <img
            src={logo}
            alt="Logo"
            className="h-10 w-auto mb-6 cursor-pointer"
          />
        </Link>
        <h2 className="text-2xl font-bold mb-6 text-gray-800">Sign up</h2>
        <form onSubmit={handleSubmit} className="w-full">
          <input
            type="text"
            placeholder="Full Name (e.g., John Doe)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="w-full px-4 py-3 rounded-lg border border-gray-300 mb-4 focus:outline-none focus:ring-2 focus:ring-black transition"
          />
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-4 py-3 rounded-lg border border-gray-300 mb-4 focus:outline-none focus:ring-2 focus:ring-black transition"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full px-4 py-3 rounded-lg border border-gray-300 mb-4 focus:outline-none focus:ring-2 focus:ring-black transition"
          />
          <input
            type="password"
            placeholder="Confirm Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            className="w-full px-4 py-3 rounded-lg border border-gray-300 mb-6 focus:outline-none focus:ring-2 focus:ring-black transition"
          />
          <button
            type="submit"
            className="w-full bg-black hover:bg-gray-900 text-white py-3 rounded-lg font-semibold transition mb-2 shadow-md"
          >
            Sign up
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full py-3 rounded-lg font-semibold transition mb-2 bg-transparent text-black hover:underline focus:outline-none"
          >
            Back
          </button>
        </form>
      </div>
    </div>
  );
};

export default SignupPage;
