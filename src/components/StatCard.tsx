import type { ReactNode } from 'react';
import { Box, Card, CardContent, Typography } from '@mui/material';

interface StatCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: ReactNode;
  color?: 'primary' | 'secondary' | 'warning' | 'error' | 'info' | 'success';
}

const COLOR_MAP = {
  primary: { bg: '#e0f2fe', fg: '#0369a1' },
  secondary: { bg: '#d1fae5', fg: '#059669' },
  warning: { bg: '#fef3c7', fg: '#d97706' },
  error: { bg: '#fee2e2', fg: '#dc2626' },
  info: { bg: '#e0f2fe', fg: '#0284c7' },
  success: { bg: '#dcfce7', fg: '#16a34a' },
};

export default function StatCard({
  title,
  value,
  subtitle,
  icon,
  color = 'primary',
}: StatCardProps) {
  const palette = COLOR_MAP[color];

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 1.5,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block' }}
            >
              {title}
            </Typography>
            <Typography
              variant="h4"
              sx={{ mt: 0.75, fontWeight: 800, color: palette.fg, fontVariantNumeric: 'tabular-nums' }}
            >
              {value}
            </Typography>
            {subtitle && (
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          <Box
            sx={{
              width: 42,
              height: 42,
              borderRadius: 2.5,
              bgcolor: palette.bg,
              color: palette.fg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {icon}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}
