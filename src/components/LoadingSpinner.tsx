import { Box, CircularProgress, Typography } from '@mui/material';

interface LoadingSpinnerProps {
  message?: string;
  fullScreen?: boolean;
  minHeight?: number | string;
}

export default function LoadingSpinner({
  message = 'Loading...',
  fullScreen = false,
  minHeight = 220,
}: LoadingSpinnerProps) {
  return (
    <Box
      role="status"
      aria-live="polite"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1.5,
        minHeight: fullScreen ? '100vh' : minHeight,
        width: '100%',
        p: 3,
      }}
    >
      <CircularProgress size={34} thickness={4} />
      <Typography variant="body2" color="text.secondary">
        {message}
      </Typography>
    </Box>
  );
}
