import React from 'react';

function Divider() {
  return (
    <div
      style={{
        position: 'fixed',
        left: '50%',
        top: 0,
        bottom: 0,
        width: '1px',
        backgroundColor: '#e0e0e0',
        zIndex: 10,
        transform: 'translateX(-50%)',
        height: '100vh',
      }}
    />
  );
}

export default Divider;
