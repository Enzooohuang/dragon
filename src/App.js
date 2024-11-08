import { useNavigate } from 'react-router-dom';
import './App.css';

function App() {
  const navigate = useNavigate();

  return (
    <div className='landing-page'>
      <button
        className='start-button'
        onClick={() => navigate('/workspace')}
      >
        Start Writing
      </button>
    </div>
  );
}

export default App;
