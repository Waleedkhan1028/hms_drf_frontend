import type { ReactNode } from 'react';
import { Box } from '@mui/material';

interface FilterPanelProps {
  children: ReactNode;
}

export default function FilterPanel({ children }: FilterPanelProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        flexWrap: 'wrap',
        alignItems: { xs: 'stretch', sm: 'center' },
        gap: 1.5,
      }}
    >
      {children}
    </Box>
  );
}
