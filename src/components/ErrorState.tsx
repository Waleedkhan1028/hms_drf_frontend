import { Alert, AlertTitle, Button } from '@mui/material';
import { RefreshCw } from 'lucide-react';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export default function ErrorState({
  title = 'Unable to load data',
  message = 'Please check your connection and try again.',
  onRetry,
}: ErrorStateProps) {
  return (
    <Alert
      severity="error"
      variant="outlined"
      sx={{ borderRadius: 2, my: 1 }}
      action={
        onRetry ? (
          <Button
            color="error"
            size="small"
            startIcon={<RefreshCw size={14} />}
            onClick={onRetry}
          >
            Retry
          </Button>
        ) : undefined
      }
    >
      <AlertTitle>{title}</AlertTitle>
      {message}
    </Alert>
  );
}
