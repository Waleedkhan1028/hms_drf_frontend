import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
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
import { UserPlus } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import PageHeader from '../components/PageHeader';
import DataTable, { type ColumnDef } from '../components/DataTable';
import FormDialog from '../components/FormDialog';
import { useAppDispatch } from '../app/hooks';
import { useCreateStaffMutation, useGetStaffQuery } from '../features/auth/authApi';
import { showSnackbar } from '../features/ui/uiSlice';
import { extractApiErrorMessage } from '../utils/errorHelpers';
import type { User } from '../types';

const staffSchema = z.object({
  username: z.string().trim().min(3, 'Username must be at least 3 characters'),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['DOCTOR', 'PHARMACIST', 'LAB_TECH', 'ADMIN']),
});

type StaffFormValues = z.infer<typeof staffSchema>;

const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Admin',
  DOCTOR: 'Doctor',
  PHARMACIST: 'Pharmacist',
  LAB_TECH: 'Lab Technician',
};

export default function StaffPage() {
  const dispatch = useAppDispatch();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formError, setFormError] = useState('');

  const { data: staff = [], isLoading, error, refetch } = useGetStaffQuery();
  const [createStaff, { isLoading: saving }] = useCreateStaffMutation();

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StaffFormValues>({
    resolver: zodResolver(staffSchema),
    defaultValues: { username: '', email: '', password: '', role: 'DOCTOR' },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((member) => {
      if (roleFilter && member.role !== roleFilter) return false;
      if (!q) return true;
      return (
        member.username.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        member.role.toLowerCase().includes(q)
      );
    });
  }, [staff, search, roleFilter]);

  function openCreateDialog() {
    setFormError('');
    reset({ username: '', email: '', password: '', role: 'DOCTOR' });
    setDialogOpen(true);
  }

  async function onSubmit(values: StaffFormValues) {
    setFormError('');
    try {
      await createStaff(values).unwrap();
      dispatch(showSnackbar({ message: 'Staff account created.', severity: 'success' }));
      setDialogOpen(false);
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Could not create staff account.'));
    }
  }

  const columns: ColumnDef<User>[] = [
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
      label: 'Staff Member',
      sortValue: (row) => row.username,
      render: (row) => (
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: '0.8rem' }}>
            {row.username[0]?.toUpperCase() || 'S'}
          </Avatar>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {row.username}
          </Typography>
        </Stack>
      ),
    },
    {
      id: 'email',
      label: 'Email',
      render: (row) => row.email || '—',
    },
    {
      id: 'role',
      label: 'Role',
      sortValue: (row) => row.role,
      render: (row) => (
        <Chip
          size="small"
          label={ROLE_LABELS[row.role] || row.role}
          color={row.role === 'ADMIN' ? 'secondary' : 'primary'}
          variant="outlined"
        />
      ),
    },
  ];

  return (
    <DashboardLayout title="Staff Accounts">
      <PageHeader
        title="Hospital Staff Management"
        subtitle="Create and manage Doctor, Pharmacist, Lab Technician, and Admin accounts"
        actions={
          <Button
            variant="contained"
            startIcon={<UserPlus size={16} />}
            onClick={openCreateDialog}
          >
            Add Staff Account
          </Button>
        }
      />

      <DataTable
        rows={filtered}
        columns={columns}
        getRowId={(row) => row.id}
        loading={isLoading}
        error={error ? extractApiErrorMessage(error, 'Failed to load staff list.') : null}
        onRetry={refetch}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by username, email, or role..."
        emptyTitle="No staff accounts found"
        filters={
          <TextField
            select
            size="small"
            label="Role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            sx={{ minWidth: { xs: '100%', sm: 180 } }}
          >
            <MenuItem value="">All Roles</MenuItem>
            <MenuItem value="DOCTOR">Doctor</MenuItem>
            <MenuItem value="PHARMACIST">Pharmacist</MenuItem>
            <MenuItem value="LAB_TECH">Lab Technician</MenuItem>
            <MenuItem value="ADMIN">Admin</MenuItem>
          </TextField>
        }
      />

      <FormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Create Staff Account"
        subtitle="Provision a new Doctor, Pharmacist, Lab Technician, or Admin user"
        actions={
          <>
            <Button onClick={() => setDialogOpen(false)} color="inherit" disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="create-staff-form" variant="contained" disabled={saving}>
              {saving ? 'Creating...' : 'Create Account'}
            </Button>
          </>
        }
      >
        <Box
          component="form"
          id="create-staff-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <Stack spacing={2}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              label="Username"
              fullWidth
              required
              error={Boolean(errors.username)}
              helperText={errors.username?.message}
              {...register('username')}
            />
            <TextField
              label="Email Address"
              type="email"
              fullWidth
              required
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
              {...register('email')}
            />
            <TextField
              label="Password"
              type="password"
              fullWidth
              required
              error={Boolean(errors.password)}
              helperText={errors.password?.message}
              {...register('password')}
            />
            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <TextField select label="Role" fullWidth required {...field}>
                  <MenuItem value="DOCTOR">Doctor</MenuItem>
                  <MenuItem value="PHARMACIST">Pharmacist</MenuItem>
                  <MenuItem value="LAB_TECH">Lab Technician</MenuItem>
                  <MenuItem value="ADMIN">Admin</MenuItem>
                </TextField>
              )}
            />
          </Stack>
        </Box>
      </FormDialog>
    </DashboardLayout>
  );
}
