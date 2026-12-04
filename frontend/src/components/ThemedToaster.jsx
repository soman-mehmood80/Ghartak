import { Toaster } from 'react-hot-toast';
import { useTheme } from '../context/ThemeContext';

export default function ThemedToaster() {
  const { theme } = useTheme();
  return (
    <Toaster
      position="top-center"
      toastOptions={{
        duration: 2800,
        style: { borderRadius: '12px', background: theme.ink, color: '#fff', fontSize: '14px' },
        success: { iconTheme: { primary: theme.accent, secondary: theme.ink } },
      }}
    />
  );
}
