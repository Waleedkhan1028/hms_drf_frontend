import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Box,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Popover,
  Typography,
} from '@mui/material';
import { AlertTriangle, Bell, CalendarClock, FlaskConical } from 'lucide-react';
import { useAppSelector } from '../app/hooks';
import { useGetAppointmentsQuery } from '../features/appointments/appointmentsApi';
import { useGetLabReportsQuery } from '../features/lab/labApi';
import { useGetMedicinesQuery } from '../features/pharmacy/pharmacyApi';
import { isMedicineExpired, isMedicineLowStock } from '../utils/formatters';

export default function NotificationMenu() {
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const role = user?.role;
  const canSeeAppointments =
    role === 'ADMIN' || role === 'DOCTOR' || role === 'PATIENT';
  const canSeeLabs =
    role === 'ADMIN' || role === 'DOCTOR' || role === 'PATIENT' || role === 'LAB_TECH';
  const canSeePharmacy = role === 'ADMIN' || role === 'PHARMACIST';

  const { data: appointments = [] } = useGetAppointmentsQuery(undefined, {
    skip: !user || !canSeeAppointments,
  });
  const { data: labReports = [] } = useGetLabReportsQuery(undefined, {
    skip: !user || !canSeeLabs,
  });
  const { data: medicines = [] } = useGetMedicinesQuery(undefined, {
    skip: !user || !canSeePharmacy,
  });

  const alerts = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      subtitle: string;
      path: string;
      type: 'appt' | 'lab' | 'stock';
    }> = [];

    if (canSeeAppointments) {
      const pendingAppts = appointments.filter((a) => a.status === 'PENDING').length;
      if (pendingAppts > 0) {
        items.push({
          id: 'pending-appts',
          title: `${pendingAppts} Pending Appointment${pendingAppts > 1 ? 's' : ''}`,
          subtitle: 'Awaiting confirmation or review',
          path: '/appointments',
          type: 'appt',
        });
      }
    }

    if (canSeeLabs) {
      const pendingLabs = labReports.filter((r) => r.status === 'PENDING').length;
      if (pendingLabs > 0) {
        items.push({
          id: 'pending-labs',
          title: `${pendingLabs} Pending Lab Report${pendingLabs > 1 ? 's' : ''}`,
          subtitle: 'Results not yet completed',
          path: role === 'DOCTOR' ? '/appointments' : '/lab',
          type: 'lab',
        });
      }
    }

    if (canSeePharmacy) {
      const stockIssues = medicines.filter(
        (m) => isMedicineExpired(m.expiry_date) || isMedicineLowStock(m.stock)
      ).length;
      if (stockIssues > 0) {
        items.push({
          id: 'stock-alerts',
          title: `${stockIssues} Pharmacy Alert${stockIssues > 1 ? 's' : ''}`,
          subtitle: 'Low-stock or expired medicines',
          path: '/pharmacy',
          type: 'stock',
        });
      }
    }

    return items;
  }, [
    appointments,
    labReports,
    medicines,
    canSeeAppointments,
    canSeeLabs,
    canSeePharmacy,
    role,
  ]);

  return (
    <>
      <IconButton
        aria-label="Open notifications"
        onClick={(e) => setAnchorEl(e.currentTarget)}
        sx={{ color: 'text.secondary' }}
      >
        <Badge badgeContent={alerts.length} color="error">
          <Bell size={20} />
        </Badge>
      </IconButton>

      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              width: { xs: 280, sm: 320 },
              mt: 1,
              borderRadius: 3,
              border: '1px solid',
              borderColor: 'divider',
              boxShadow: '0 10px 30px rgba(15, 23, 42, 0.12)',
            },
          },
        }}
      >
        <Box sx={{ px: 2, py: 1.5 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            Notifications
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Live system alerts from your records
          </Typography>
        </Box>
        <Divider />

        {alerts.length === 0 ? (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              No active alerts right now.
            </Typography>
          </Box>
        ) : (
          <List disablePadding>
            {alerts.map((alert) => (
              <ListItemButton
                key={alert.id}
                onClick={() => {
                  setAnchorEl(null);
                  navigate(alert.path);
                }}
                sx={{ py: 1.25, px: 2 }}
              >
                <ListItemIcon sx={{ minWidth: 36, color: 'primary.main' }}>
                  {alert.type === 'appt' ? (
                    <CalendarClock size={18} />
                  ) : alert.type === 'lab' ? (
                    <FlaskConical size={18} />
                  ) : (
                    <AlertTriangle size={18} color="#d97706" />
                  )}
                </ListItemIcon>
                <ListItemText
                  primary={alert.title}
                  secondary={alert.subtitle}
                  slotProps={{
                    primary: { sx: { fontSize: '0.85rem', fontWeight: 600 } },
                    secondary: { sx: { fontSize: '0.75rem' } },
                  }}
                />
              </ListItemButton>
            ))}
          </List>
        )}
      </Popover>
    </>
  );
}
