import { useState } from 'react';
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Link,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { HeartPulse } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { useRegisterMutation } from '../features/auth/authApi';
import { showSnackbar } from '../features/ui/uiSlice';
import { extractApiErrorMessage } from '../utils/errorHelpers';

const signupSchema = z.object({
  username: z.string().trim().min(3, 'Username must be at least 3 characters'),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['PATIENT', 'DOCTOR']),
});

type SignupFormValues = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const access = useAppSelector((state) => state.auth.access);
  const [registerUser, { isLoading }] = useRegisterMutation();
  const [serverError, setServerError] = useState('');

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      username: '',
      email: '',
      password: '',
      role: 'PATIENT',
    },
  });

  if (access) {
    return <Navigate to="/dashboard" replace />;
  }

  async function onSubmit(values: SignupFormValues) {
    setServerError('');
    try {
      await registerUser(values).unwrap();
      dispatch(
        showSnackbar({
          message: 'Account created! Please sign in.',
          severity: 'success',
        })
      );
      navigate('/login');
    } catch (err) {
      setServerError(extractApiErrorMessage(err, 'Registration failed.'));
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #e0f2fe 0%, #f8fafc 55%, #d1fae5 100%)',
        p: { xs: 2, sm: 3 },
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 460 }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={1} sx={{ mb: 3, alignItems: 'center' }}>
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: 3,
                bgcolor: 'primary.main',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <HeartPulse size={26} />
            </Box>
            <Typography variant="h5" color="primary.dark" sx={{ fontWeight: 800 }}>
              Create Account
            </Typography>
            <Typography variant="body2" color="text.secondary" align="center">
              Register as a Patient or Doctor to access HMS Pro
            </Typography>
          </Stack>

          <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <Stack spacing={2}>
              {serverError && <Alert severity="error">{serverError}</Alert>}

              <TextField
                label="Username"
                autoComplete="username"
                fullWidth
                required
                error={Boolean(errors.username)}
                helperText={errors.username?.message}
                {...register('username')}
              />

              <TextField
                label="Email Address"
                type="email"
                autoComplete="email"
                fullWidth
                required
                error={Boolean(errors.email)}
                helperText={errors.email?.message}
                {...register('email')}
              />

              <TextField
                label="Password"
                type="password"
                autoComplete="new-password"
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
                  <TextField
                    select
                    label="Account Role"
                    fullWidth
                    required
                    error={Boolean(errors.role)}
                    helperText={errors.role?.message}
                    {...field}
                  >
                    <MenuItem value="PATIENT">Patient</MenuItem>
                    <MenuItem value="DOCTOR">Doctor</MenuItem>
                  </TextField>
                )}
              />

              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={isLoading}
                sx={{ mt: 0.5 }}
              >
                {isLoading ? 'Creating account...' : 'Create Account'}
              </Button>
            </Stack>
          </Box>

          <Typography
            variant="body2"
            color="text.secondary"
            align="center"
            sx={{ mt: 3 }}
          >
            Already have an account?{' '}
            <Link component={RouterLink} to="/login" sx={{ fontWeight: 600 }}>
              Sign in
            </Link>
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
