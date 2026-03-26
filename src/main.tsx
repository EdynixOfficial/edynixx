import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import ExtraToolsApp from './ExtraToolsApp.tsx';
import EdynixAIChat from './EdynixAIChat.tsx';
import './index.css';
import { AuthProvider } from './AuthContext.tsx';

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <AuthProvider>
        <App />
      </AuthProvider>
    </StrictMode>,
  );
}

const extraToolsRootElement = document.getElementById('extraToolsRoot');
if (extraToolsRootElement) {
  createRoot(extraToolsRootElement).render(
    <StrictMode>
      <AuthProvider>
        <ExtraToolsApp />
      </AuthProvider>
    </StrictMode>,
  );
}
