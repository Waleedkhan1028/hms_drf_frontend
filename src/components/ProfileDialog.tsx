import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { useUpdateMeMutation } from '../features/auth/authApi';
import { useGetDoctorsQuery, useUpdateDoctorMutation } from '../features/doctors/doctorsApi';
import { useGetPatientQuery, useUpdatePatientMutation } from '../features/patients/patientsApi';
import { useGetAppointmentsQuery } from '../features/appointments/appointmentsApi';
import { showSnackbar } from '../features/ui/uiSlice';
import { extractApiErrorMessage } from '../utils/errorHelpers';
import FormDialog from './FormDialog';

interface ProfileDialogProps {
  open: boolean;
  onClose: () => void;
}

export default function ProfileDialog({ open, onClose }: ProfileDialogProps) {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  const [username, setUsername] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [specialization, setSpecialization] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [contact, setContact] = useState('');
  const [gender, setGender] = useState('');
  const [error, setError] = useState('');

  const { data: doctors = [] } = useGetDoctorsQuery(undefined, {
    skip: !open || user?.role !== 'DOCTOR',
  });
  const { data: appointments = [] } = useGetAppointmentsQuery(undefined, {
    skip: !open || user?.role !== 'PATIENT',
  });

  const doctorProfile = doctors.find((d) => d.user.id === user?.id);
  const patientIdFromAppt = appointments.find(
    (a) => a.patient_info?.user?.id === user?.id
  )?.patient;
  const { data: patientProfile } = useGetPatientQuery(patientIdFromAppt as number, {
    skip: !open || user?.role !== 'PATIENT' || !patientIdFromAppt,
  });

  const [updateMe, { isLoading: savingUser }] = useUpdateMeMutation();
  const [updateDoctor, { isLoading: savingDoc }] = useUpdateDoctorMutation();
  const [updatePatient, { isLoading: savingPat }] = useUpdatePatientMutation();

  useEffect(() => {
    if (!open || !user) return;
    setUsername(user.username);
    setEmail(user.email);
    setError('');
    if (doctorProfile) {
      setSpecialization(doctorProfile.specialization || '');
      setPhone(doctorProfile.phone || '');
    }
    if (patientProfile) {
      setAge(patientProfile.age != null ? String(patientProfile.age) : '');
      setContact(patientProfile.contact || '');
      setGender(patientProfile.gender || '');
    }
  }, [open, user, doctorProfile, patientProfile]);

  const saving = savingUser || savingDoc || savingPat;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError('');

    try {
      await updateMe({ username: username.trim(), email: email.trim() }).unwrap();

      if (user.role === 'DOCTOR' && doctorProfile) {
        await updateDoctor({
          id: doctorProfile.id,
          specialization: specialization.trim(),
          phone: phone.trim(),
        }).unwrap();
      }

      if (user.role === 'PATIENT' && patientProfile) {
        await updatePatient({
          id: patientProfile.id,
          age: age ? Number(age) : null,
          contact: contact.trim(),
          gender: gender.trim(),
        }).unwrap();
      }

      dispatch(showSnackbar({ message: 'Profile updated successfully.', severity: 'success' }));
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to update profile.'));
    }
  }

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title="My Profile"
      subtitle={`Signed in as ${user?.role || ''}`}
      actions={
        <>
          <Button onClick={onClose} color="inherit" disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="profile-edit-form"
            variant="contained"
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </>
      }
    >
      <Box component="form" id="profile-edit-form" onSubmit={handleSubmit}>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            fullWidth
          />
          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            fullWidth
          />

          {user?.role === 'DOCTOR' && doctorProfile && (
            <>
              <Divider />
              <Typography variant="subtitle2" color="text.secondary">
                Doctor Details
              </Typography>
              <TextField
                label="Specialization"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                fullWidth
              />
              <TextField
                label="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                fullWidth
              />
            </>
          )}

          {user?.role === 'PATIENT' && patientProfile && (
            <>
              <Divider />
              <Typography variant="subtitle2" color="text.secondary">
                Patient Details
              </Typography>
              <TextField
                label="Age"
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                fullWidth
              />
              <TextField
                select
                label="Gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                fullWidth
              >
                <MenuItem value="">Not specified</MenuItem>
                <MenuItem value="Male">Male</MenuItem>
                <MenuItem value="Female">Female</MenuItem>
                <MenuItem value="Other">Other</MenuItem>
              </TextField>
              <TextField
                label="Contact"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                fullWidth
              />
            </>
          )}
        </Stack>
      </Box>
    </FormDialog>
  );
}
