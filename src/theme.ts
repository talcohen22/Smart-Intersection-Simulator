import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    primary: { main: '#14507a' },
    secondary: { main: '#8a5a00' },
    success: { main: '#1b7f4b' },
    background: { default: '#f3f5f7', paper: '#ffffff' },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"Segoe UI", system-ui, sans-serif',
    h4: { fontWeight: 700 },
    h6: { fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiPaper: { defaultProps: { variant: 'outlined' } },
    // A clear ring for keyboard users on every clickable control.
    MuiButtonBase: {
      styleOverrides: { root: { '&.Mui-focusVisible': { outline: '3px solid #e08a00', outlineOffset: 2 } } },
    },
    MuiSlider: {
      styleOverrides: { thumb: { '&.Mui-focusVisible': { outline: '3px solid #e08a00', outlineOffset: 2 } } },
    },
    // Finger-sized targets on phones.
    MuiButton: { styleOverrides: { root: { '@media (max-width: 599.95px)': { minHeight: 44 } } } },
    MuiToggleButton: {
      styleOverrides: {
        root: { '&:hover': { backgroundColor: '#e3edf4' }, '@media (max-width: 599.95px)': { minWidth: 48, minHeight: 44 } },
      },
    },
  },
});
