import { useMemo, useState } from 'react';
import { Box, Button, Divider, Stack, Typography } from '@mui/material';
import { Eye } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import PageHeader from '../components/PageHeader';
import DataTable, { type ColumnDef } from '../components/DataTable';
import FormDialog from '../components/FormDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  useGetDoctorNoteQuery,
  useGetPrescriptionsQuery,
} from '../features/prescriptions/prescriptionsApi';
import { extractApiErrorMessage } from '../utils/errorHelpers';
import { formatDateTime } from '../utils/formatters';
import type { Prescription } from '../types';

function PrescriptionDetailDialog({
  prescription,
  onClose,
}: {
  prescription: Prescription | null;
  onClose: () => void;
}) {
  const open = Boolean(prescription);
  const { data: note, isLoading: loadingNote } = useGetDoctorNoteQuery(
    prescription?.appointment ?? 0,
    { skip: !open }
  );

  if (!prescription) return null;

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={`Prescription #${prescription.id}`}
      subtitle={`Appointment #${prescription.appointment} · Issued ${formatDateTime(prescription.created_at)}`}
      actions={
        <Button onClick={onClose} variant="outlined" color="inherit">
          Close
        </Button>
      }
    >
      <Stack spacing={2}>
        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
            PATIENT &amp; PHYSICIAN
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.25, fontWeight: 600 }}>
            {prescription.appointment_info?.patient_info?.user?.username || 'Patient'} — Dr.{' '}
            {prescription.appointment_info?.doctor_info?.user?.username || 'Doctor'}
          </Typography>
        </Box>

        <Divider />

        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
            PRESCRIBED MEDICATIONS
          </Typography>
          <Typography
            variant="body2"
            sx={{
              mt: 0.5,
              p: 1.5,
              fontWeight: 600,
              borderRadius: 2,
              bgcolor: '#f0fdf4',
              borderLeft: '4px solid #16a34a',
              whiteSpace: 'pre-wrap',
            }}
          >
            {prescription.medications}
          </Typography>
        </Box>

        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
            INSTRUCTIONS
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>
            {prescription.instructions || 'No specific instructions.'}
          </Typography>
        </Box>

        <Divider />

        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
            CLINICAL NOTE / DIAGNOSIS
          </Typography>
          {loadingNote ? (
            <LoadingSpinner minHeight={60} />
          ) : note ? (
            <Box sx={{ mt: 0.5 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {note.diagnosis}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>
                {note.notes}
              </Typography>
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              No clinical note recorded for this appointment.
            </Typography>
          )}
        </Box>
      </Stack>
    </FormDialog>
  );
}

export default function PrescriptionsPage() {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Prescription | null>(null);

  const {
    data: prescriptions = [],
    isLoading,
    error,
    refetch,
  } = useGetPrescriptionsQuery();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return prescriptions;
    return prescriptions.filter((rx) => {
      const patient = rx.appointment_info?.patient_info?.user?.username?.toLowerCase() || '';
      const doctor = rx.appointment_info?.doctor_info?.user?.username?.toLowerCase() || '';
      return (
        String(rx.id).includes(q) ||
        String(rx.appointment).includes(q) ||
        patient.includes(q) ||
        doctor.includes(q) ||
        rx.medications.toLowerCase().includes(q)
      );
    });
  }, [prescriptions, search]);

  const columns: ColumnDef<Prescription>[] = [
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
      sortValue: (row) => row.appointment_info?.patient_info?.user?.username || '',
      render: (row) => (
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {row.appointment_info?.patient_info?.user?.username || `Appt #${row.appointment}`}
        </Typography>
      ),
    },
    {
      id: 'doctor',
      label: 'Prescribed By',
      render: (row) =>
        `Dr. ${row.appointment_info?.doctor_info?.user?.username || '—'}`,
    },
    {
      id: 'medications',
      label: 'Medications',
      render: (row) => (
        <Typography
          variant="body2"
          sx={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
        >
          {row.medications}
        </Typography>
      ),
    },
    {
      id: 'created_at',
      label: 'Issued',
      sortValue: (row) => new Date(row.created_at).getTime(),
      render: (row) => formatDateTime(row.created_at),
    },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <Button
          size="small"
          variant="outlined"
          startIcon={<Eye size={14} />}
          onClick={() => setSelected(row)}
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <DashboardLayout title="Prescriptions & Medical Records">
      <PageHeader
        title="Prescriptions & Medical Records"
        subtitle="Review issued prescriptions and linked consultation diagnoses"
      />

      <DataTable
        rows={filtered}
        columns={columns}
        getRowId={(row) => row.id}
        loading={isLoading}
        error={error ? extractApiErrorMessage(error, 'Failed to load prescriptions.') : null}
        onRetry={refetch}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by patient, doctor, or medication..."
        emptyTitle="No prescriptions found"
        emptyDescription="Prescriptions issued during appointments will appear here."
      />

      <PrescriptionDetailDialog
        prescription={selected}
        onClose={() => setSelected(null)}
      />
    </DashboardLayout>
  );
}
