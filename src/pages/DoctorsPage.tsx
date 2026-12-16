import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Pencil } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import PageHeader from '../components/PageHeader';
import DataTable, { type ColumnDef } from '../components/DataTable';
import FormDialog from '../components/FormDialog';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import {
  useGetDoctorsQuery,
  useUpdateDoctorMutation,
} from '../features/doctors/doctorsApi';
import { showSnackbar } from '../features/ui/uiSlice';
import { extractApiErrorMessage } from '../utils/errorHelpers';
import type { Doctor } from '../types';

const editDoctorSchema = z.object({
  specialization: z.string().trim(),
  phone: z.string().trim(),
});

type EditDoctorValues = z.infer<typeof editDoctorSchema>;

export default function DoctorsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  const [search, setSearch] = useState('');
  const [specFilter, setSpecFilter] = useState('');
  const [editTarget, setEditTarget] = useState<Doctor | null>(null);
  const [formError, setFormError] = useState('');

  const { data: doctors = [], isLoading, error, refetch } = useGetDoctorsQuery();
  const [updateDoctor, { isLoading: saving }] = useUpdateDoctorMutation();

  const { register, handleSubmit, reset } = useForm<EditDoctorValues>({
    resolver: zodResolver(editDoctorSchema),
    defaultValues: { specialization: '', phone: '' },
  });

  const specializations = useMemo(() => {
    const set = new Set<string>();
    doctors.forEach((d) => {
      if (d.specialization?.trim()) set.add(d.specialization.trim());
    });
    return Array.from(set).sort();
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (specFilter && (doc.specialization || '').trim() !== specFilter) {
        return false;
      }
      if (!q) return true;
      return (
        doc.user?.username?.toLowerCase().includes(q) ||
        doc.user?.email?.toLowerCase().includes(q) ||
        (doc.specialization || '').toLowerCase().includes(q) ||
        (doc.phone || '').toLowerCase().includes(q)
      );
    });
  }, [doctors, search, specFilter]);

  function openEdit(doctor: Doctor) {
    setFormError('');
    reset({
      specialization: doctor.specialization || '',
      phone: doctor.phone || '',
    });
    setEditTarget(doctor);
  }

  async function onSubmit(values: EditDoctorValues) {
    if (!editTarget) return;
    setFormError('');
    try {
      await updateDoctor({ id: editTarget.id, ...values }).unwrap();
      dispatch(showSnackbar({ message: 'Doctor profile updated.', severity: 'success' }));
      setEditTarget(null);
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Failed to update doctor profile.'));
    }
  }

  const columns: ColumnDef<Doctor>[] = [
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
      id: 'name',
      label: 'Doctor',
      sortValue: (row) => row.user?.username || '',
      render: (row) => (
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Avatar sx={{ width: 32, height: 32, bgcolor: 'secondary.main', fontSize: '0.8rem' }}>
            {row.user?.username?.[0]?.toUpperCase() || 'D'}
          </Avatar>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Dr. {row.user?.username}
          </Typography>
        </Stack>
      ),
    },
    {
      id: 'specialization',
      label: 'Specialization',
      sortValue: (row) => row.specialization || '',
      render: (row) => (
        <Chip
          size="small"
          label={row.specialization || 'General Practice'}
          color="primary"
          variant="outlined"
        />
      ),
    },
    {
      id: 'email',
      label: 'Email',
      render: (row) => row.user?.email || '—',
    },
    {
      id: 'phone',
      label: 'Phone',
      render: (row) => row.phone || '—',
    },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => {
        const canEdit = user?.role === 'ADMIN' || user?.id === row.user?.id;
        return canEdit ? (
          <Button
            size="small"
            variant="outlined"
            startIcon={<Pencil size={14} />}
            onClick={() => openEdit(row)}
          >
            Edit
          </Button>
        ) : (
          '—'
        );
      },
    },
  ];

  return (
    <DashboardLayout title="Doctors">
      <PageHeader
        title="Doctors Directory"
        subtitle="Browse medical specialists and contact details"
      />

      <DataTable
        rows={filteredDoctors}
        columns={columns}
        getRowId={(row) => row.id}
        loading={isLoading}
        error={error ? extractApiErrorMessage(error, 'Failed to load doctors.') : null}
        onRetry={refetch}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name, specialization, or phone..."
        emptyTitle="No doctors found"
        filters={
          <TextField
            select
            size="small"
            label="Specialization"
            value={specFilter}
            onChange={(e) => setSpecFilter(e.target.value)}
            sx={{ minWidth: { xs: '100%', sm: 200 } }}
          >
            <MenuItem value="">All Specializations</MenuItem>
            {specializations.map((spec) => (
              <MenuItem key={spec} value={spec}>
                {spec}
              </MenuItem>
            ))}
          </TextField>
        }
      />

      <FormDialog
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Edit Doctor: Dr. ${editTarget?.user?.username || ''}`}
        actions={
          <>
            <Button onClick={() => setEditTarget(null)} color="inherit" disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="edit-doctor-form" variant="contained" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </>
        }
      >
        <Box
          component="form"
          id="edit-doctor-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <Stack spacing={2}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              label="Specialization"
              placeholder="e.g. Cardiology, Pediatrics"
              fullWidth
              {...register('specialization')}
            />
            <TextField
              label="Phone"
              placeholder="e.g. +92 300 0000000"
              fullWidth
              {...register('phone')}
            />
          </Stack>
        </Box>
      </FormDialog>
    </DashboardLayout>
  );
}
