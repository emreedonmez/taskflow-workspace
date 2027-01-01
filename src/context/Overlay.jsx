import { createContext, useContext, useState } from 'react';
import { Editor } from '../components/Editors.jsx';

export const OverlayContext = createContext(null);

export function OverlayProvider({ children }) {
  const [overlay, setOverlay] = useState(null);
  return (
    <OverlayContext.Provider value={setOverlay}>
      {children}
      {overlay && (
        <Editor
          key={overlay.type + (overlay.id ?? '')}
          overlay={overlay}
          onClose={() => setOverlay(null)}
        />
      )}
    </OverlayContext.Provider>
  );
}

export const useOverlay = () => useContext(OverlayContext);
