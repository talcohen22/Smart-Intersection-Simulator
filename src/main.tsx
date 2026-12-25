import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CssBaseline, GlobalStyles, ThemeProvider } from '@mui/material';
import App from './App';
import { theme } from './theme';

const animations = {
  '.drive': { animation: 'drive linear infinite' },
  '@keyframes drive': { from: { transform: 'translateY(0)' }, to: { transform: 'translateY(90px)', opacity: 0.2 } },
  '.flash': { animation: 'flash 0.8s steps(2) infinite' },
  '@keyframes flash': { '50%': { opacity: 0.45 } },
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <GlobalStyles styles={animations} />
      <App />
    </ThemeProvider>
  </StrictMode>,
);
