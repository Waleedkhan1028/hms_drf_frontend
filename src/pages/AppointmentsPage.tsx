import { useMemo, useState } from 'react';
import { Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { BellRing, CalendarPlus, Eye, Trash2 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import PageHeader from '../components/PageHeader';
import DataTable, { type ColumnDef } from '../components/DataTable';
import StatusChip from '../components/StatusChip';
import ConfirmationDialog from '../components/ConfirmationDialog';
import BookAppointmentDialog from '../features/appointments/BookAppointmentDialog';
import ConsultationDialog from '../features/appointments/ConsultationDialog';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import {
  useDeleteAppointmentMutation,
  useGetAppointmentsQuery,
  useTriggerRemindersMutation,
  useUpdateAppointmentMutation,
} from '../features/appointments/appointmentsApi';
import { showSnackbar } from '../features/ui/uiSlice';
import { extractApiErrorMessage } from '../utils/errorHelpers';
import { formatDateTime } from '../utils/formatters';
import type { Appointment, AppointmentStatus } from '../types';

export default function AppointmentsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const canManageStatus = user?.role === 'DOCTOR' || user?.role === 'ADMIN';

  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [bookOpen, setBookOpen] = useState(false);
  const [consultTarget, setConsultTarget] = useState<Appointment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null);

  const {
    data: appointments = [],
    isLoading,
    error,
    refetch,
  } = useGetAppointmentsQuery(statusFilter ? { status: statusFilter } : undefined);

  const [updateAppointment] = useUpdateAppointmentMutation();
  const [deleteAppointment, { isLoading: deleting }] = useDeleteAppointmentMutation();
  const [triggerReminders, { isLoading: sendingReminders }] =
    useTriggerRemindersMutation();

  const filteredAppointments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return appointments;
    return appointments.filter((appt) => {
      const patientName = appt.patient_info?.user?.username?.toLowerCase() || '';
      const doctorName = appt.doctor_info?.user?.username?.toLowerCase() || '';
      const problem = appt.problem?.toLowerCase() || '';
      return (
        String(appt.id).includes(q) ||
        patientName.includes(q) ||
        doctorName.includes(q) ||
        problem.includes(q)
      );
    });
  }, [appointments, search]);

  async function handleStatusChange(id: number, status: AppointmentStatus) {
    try {
      await updateAppointment({ id, status }).unwrap();
      dispatch(showSnackbar({ message: 'Appointment status updated.', severity: 'success' }));
    } catch (err) {
      dispatch(
        showSnackbar({
          message: extractApiErrorMessage(err, 'Failed to update status.'),
          severity: 'error',
        })
      );
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteAppointment(deleteTarget.id).unwrap();
      dispatch(showSnackbar({ message: 'Appointment removed.', severity: 'success' }));
      setDeleteTarget(null);
    } catch (err) {
      dispatch(
        showSnackbar({
          message: extractApiErrorMessage(err, 'Could not delete appointment.'),
          severity: 'error',
        })
      );
    }
  }

  async function handleTriggerReminders() {
    try {
      const res = await triggerReminders().unwrap();
      dispatch(showSnackbar({ message: res.message, severity: 'info' }));
    } catch (err) {
      dispatch(
        showSnackbar({
          message: extractApiErrorMessage(err, 'Failed to trigger reminders.'),
          severity: 'error',
        })
      );
    }
  }

  const columns: ColumnDef<Appointment>[] = [
    {
      id: 'id',
      label: '#',
      sortValue: (row) => row.id,
      render: (row) => (
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
          #{row.id}
        </Typography>
      ),
    },
    {
      id: 'patient',
      label: 'Patient',
      sortValue: (row) => row.patient_info?.user?.username || '',
      render: (row) => (
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {row.patient_info?.user?.username || `Patient #${row.patient}`}
        </Typography>
      ),
    },
    {
      id: 'doctor',
      label: 'Doctor',
      sortValue: (row) => row.doctor_info?.user?.username || '',
      render: (row) => (
        <Typography variant="body2">
          Dr. {row.doctor_info?.user?.username || `Doctor #${row.doctor}`}
        </Typography>
      ),
    },
    {
      id: 'date',
      label: 'Date & Time',
      sortValue: (row) => new Date(row.date).getTime(),
      render: (row) => (
        <Typography variant="body2" color="text.secondary">
          {formatDateTime(row.date)}
        </Typography>
      ),
    },
    {
      id: 'problem',
      label: 'Problem',
      render: (row) => (
        <Typography
          variant="body2"
          sx={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
        >
          {row.problem || '—'}
        </Typography>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      sortValue: (row) => row.status,
      render: (row) =>
        canManageStatus ? (
          <TextField
            select
            size="small"
            value={row.status}
            onChange={(e) =>
              handleStatusChange(row.id, e.target.value as AppointmentStatus)
            }
            aria-label={`Status for appointment ${row.id}`}
            sx={{ minWidth: 130 }}
          >
            <MenuItem value="PENDING">Pending</MenuItem>
            <MenuItem value="APPROVED">Approved</MenuItem>
            <MenuItem value="COMPLETED">Completed</MenuItem>
            <MenuItem value="CANCELLED">Cancelled</MenuItem>
          </TextField>
        ) : (
          <StatusChip status={row.status} />
        ),
    },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<Eye size={14} />}
            onClick={() => setConsultTarget(row)}
          >
            {user?.role === 'DOCTOR' ? 'Consult' : 'Details'}
          </Button>
          {(user?.role === 'PATIENT' || user?.role === 'ADMIN') && (
            <Button
              size="small"
              color="error"
              variant="text"
              startIcon={<Trash2 size={14} />}
              onClick={() => setDeleteTarget(row)}
            >
              Remove
            </Button>
          )}
        </Stack>
      ),
    },
  ];

  return (
    <DashboardLayout title="Appointments">
      <PageHeader
        title="Appointments"
        subtitle="Schedule visits, manage consultation status, and review clinical records"
        actions={
          <>
            {canManageStatus && (
              <Button
                variant="outlined"
                startIcon={<BellRing size={16} />}
                onClick={handleTriggerReminders}
                disabled={sendingReminders}
              >
                {sendingReminders ? 'Sending...' : 'Send Reminders'}
              </Button>
            )}
            {user?.role === 'PATIENT' && (
              <Button
                variant="contained"
                startIcon={<CalendarPlus size={16} />}
                onClick={() => setBookOpen(true)}
              >
                Book Appointment
              </Button>
            )}
          </>
        }
      />

      <DataTable
        rows={filteredAppointments}
        columns={columns}
        getRowId={(row) => row.id}
        loading={isLoading}
        error={error ? extractApiErrorMessage(error, 'Failed to load appointments.') : null}
        onRetry={refetch}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by ID, patient, doctor, or symptoms..."
        emptyTitle="No appointments found"
        emptyDescription="Booked appointments will appear here."
        filters={
          <TextField
            select
            size="small"
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            sx={{ minWidth: { xs: '100%', sm: 170 } }}
          >
            <MenuItem value="">All Statuses</MenuItem>
            <MenuItem value="PENDING">Pending</MenuItem>
            <MenuItem value="APPROVED">Approved</MenuItem>
            <MenuItem value="COMPLETED">Completed</MenuItem>
            <MenuItem value="CANCELLED">Cancelled</MenuItem>
          </TextField>
        }
      />

      <BookAppointmentDialog open={bookOpen} onClose={() => setBookOpen(false)} />

      <ConsultationDialog
        appointment={consultTarget}
        onClose={() => setConsultTarget(null)}
      />

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Remove Appointment"
        message={`Are you sure you want to remove appointment #${deleteTarget?.id}? This action cannot be undone.`}
        confirmLabel="Remove"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
