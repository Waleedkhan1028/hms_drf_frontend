import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Avatar,
  Box,
  Button,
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
  useGetPatientsQuery,
  useUpdatePatientMutation,
} from '../features/patients/patientsApi';
import { showSnackbar } from '../features/ui/uiSlice';
import { extractApiErrorMessage } from '../utils/errorHelpers';
import type { Patient } from '../types';

const editPatientSchema = z.object({
  age: z
    .string()
    .refine((v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 150), {
      message: 'Age must be between 0 and 150',
    }),
  gender: z.string(),
  contact: z.string().trim(),
});

type EditPatientValues = z.infer<typeof editPatientSchema>;

export default function PatientsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const isAdmin = user?.role === 'ADMIN';

  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('');
  const [editTarget, setEditTarget] = useState<Patient | null>(null);
  const [formError, setFormError] = useState('');

  const { data: patients = [], isLoading, error, refetch } = useGetPatientsQuery();
  const [updatePatient, { isLoading: saving }] = useUpdatePatientMutation();

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditPatientValues>({
    resolver: zodResolver(editPatientSchema),
    defaultValues: { age: '', gender: '', contact: '' },
  });

  function openEdit(patient: Patient) {
    setFormError('');
    reset({
      age: patient.age != null ? String(patient.age) : '',
      gender: patient.gender || '',
      contact: patient.contact || '',
    });
    setEditTarget(patient);
  }

  async function onSubmit(values: EditPatientValues) {
    if (!editTarget) return;
    setFormError('');
    try {
      await updatePatient({
        id: editTarget.id,
        age: values.age === '' ? null : Number(values.age),
        gender: values.gender,
        contact: values.contact,
      }).unwrap();
      dispatch(showSnackbar({ message: 'Patient profile updated.', severity: 'success' }));
      setEditTarget(null);
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Failed to update patient.'));
    }
  }

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      if (genderFilter && (p.gender || '').toLowerCase() !== genderFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        p.user?.username?.toLowerCase().includes(q) ||
        p.user?.email?.toLowerCase().includes(q) ||
        (p.contact || '').toLowerCase().includes(q)
      );
    });
  }, [patients, search, genderFilter]);

  const columns: ColumnDef<Patient>[] = [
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
      id: 'username',
      label: 'Patient',
      sortValue: (row) => row.user?.username || '',
      render: (row) => (
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: '0.8rem' }}>
            {row.user?.username?.[0]?.toUpperCase() || 'P'}
          </Avatar>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {row.user?.username}
          </Typography>
        </Stack>
      ),
    },
    {
      id: 'email',
      label: 'Email',
      render: (row) => row.user?.email || '—',
    },
    {
      id: 'gender',
      label: 'Gender',
      render: (row) => row.gender || '—',
    },
    {
      id: 'age',
      label: 'Age',
      sortValue: (row) => row.age ?? -1,
      render: (row) => (row.age != null ? row.age : '—'),
    },
    {
      id: 'contact',
      label: 'Contact',
      render: (row) => row.contact || '—',
    },
    ...(isAdmin
      ? [
          {
            id: 'actions',
            label: 'Actions',
            align: 'right' as const,
            render: (row: Patient) => (
              <Button
                size="small"
                variant="outlined"
                startIcon={<Pencil size={14} />}
                onClick={() => openEdit(row)}
              >
                Edit
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <DashboardLayout title="Patients">
      <PageHeader
        title="Patients Directory"
        subtitle="View registered patient profiles and contact information"
      />

      <DataTable
        rows={filteredPatients}
        columns={columns}
        getRowId={(row) => row.id}
        loading={isLoading}
        error={error ? extractApiErrorMessage(error, 'Failed to load patients.') : null}
        onRetry={refetch}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by username, email, or contact..."
        emptyTitle="No patients found"
        filters={
          <TextField
            select
            size="small"
            label="Gender"
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            sx={{ minWidth: { xs: '100%', sm: 160 } }}
          >
            <MenuItem value="">All Genders</MenuItem>
            <MenuItem value="Male">Male</MenuItem>
            <MenuItem value="Female">Female</MenuItem>
            <MenuItem value="Other">Other</MenuItem>
          </TextField>
        }
      />

      <FormDialog
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Edit Patient: ${editTarget?.user?.username || ''}`}
        actions={
          <>
            <Button onClick={() => setEditTarget(null)} color="inherit" disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="edit-patient-form" variant="contained" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </>
        }
      >
        <Box
          component="form"
          id="edit-patient-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <Stack spacing={2}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              label="Age"
              type="number"
              fullWidth
              error={Boolean(errors.age)}
              helperText={errors.age?.message}
              {...register('age')}
            />
            <Controller
              name="gender"
              control={control}
              render={({ field }) => (
                <TextField select label="Gender" fullWidth {...field}>
                  <MenuItem value="">Not specified</MenuItem>
                  <MenuItem value="Male">Male</MenuItem>
                  <MenuItem value="Female">Female</MenuItem>
                  <MenuItem value="Other">Other</MenuItem>
                </TextField>
              )}
            />
            <TextField label="Contact" fullWidth {...register('contact')} />
          </Stack>
        </Box>
      </FormDialog>
    </DashboardLayout>
  );
}
