import { Chip } from '@mui/material';

interface StatusChipProps {
  status: string;
  label?: string;
}

const STATUS_STYLES: Record<
  string,
  { bg: string; color: string; border: string; defaultLabel?: string }
> = {
  PENDING: {
    bg: '#fef3c7',
    color: '#92400e',
    border: '#fcd34d',
  },
  APPROVED: {
    bg: '#dbeafe',
    color: '#1e40af',
    border: '#93c5fd',
  },
  COMPLETED: {
    bg: '#dcfce7',
    color: '#166534',
    border: '#86efac',
  },
  CANCELLED: {
    bg: '#fee2e2',
    color: '#991b1b',
    border: '#fca5a5',
  },
  EXPIRED: {
    bg: '#fee2e2',
    color: '#991b1b',
    border: '#fca5a5',
    defaultLabel: 'Expired',
  },
  LOW_STOCK: {
    bg: '#fef3c7',
    color: '#92400e',
    border: '#fcd34d',
    defaultLabel: 'Low Stock',
  },
  IN_STOCK: {
    bg: '#dcfce7',
    color: '#166534',
    border: '#86efac',
    defaultLabel: 'In Stock',
  },
};

export default function StatusChip({ status, label }: StatusChipProps) {
  const key = status.toUpperCase();
  const style = STATUS_STYLES[key] || {
    bg: '#f1f5f9',
    color: '#334155',
    border: '#cbd5e1',
  };

  return (
    <Chip
      size="small"
      label={label || style.defaultLabel || status}
      sx={{
        bgcolor: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
        fontWeight: 700,
        fontSize: '0.7rem',
        letterSpacing: '0.03em',
        height: 24,
      }}
    />
  );
}
