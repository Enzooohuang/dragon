import React, { CSSProperties } from 'react';

const dividerStyle: CSSProperties = {
  position: 'fixed',
  left: '50%',
  top: 0,
  bottom: 0,
  width: '1px',
  backgroundColor: '#e0e0e0',
  zIndex: 10,
  transform: 'translateX(-50%)',
  height: '100vh',
};

function Divider(): JSX.Element {
  return <div style={dividerStyle} />;
}

export default Divider; 