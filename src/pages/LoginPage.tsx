import { useState } from 'react';
import { Link as RouterLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { HeartPulse } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { useLoginMutation } from '../features/auth/authApi';
import { showSnackbar } from '../features/ui/uiSlice';
import { extractApiErrorMessage } from '../utils/errorHelpers';

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const access = useAppSelector((state) => state.auth.access);
  const [login, { isLoading }] = useLoginMutation();
  const [serverError, setServerError] = useState('');

  const fromPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ||
    '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  if (access) {
    return <Navigate to="/dashboard" replace />;
  }

  async function onSubmit(values: LoginFormValues) {
    setServerError('');
    try {
      await login(values).unwrap();
      dispatch(showSnackbar({ message: 'Signed in successfully.', severity: 'success' }));
      navigate(fromPath, { replace: true });
    } catch (err) {
      setServerError(extractApiErrorMessage(err, 'Invalid username or password.'));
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
      <Card sx={{ width: '100%', maxWidth: 420 }}>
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
              HMS Pro
            </Typography>
            <Typography variant="body2" color="text.secondary" align="center">
              Hospital Management System — Sign in to continue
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
                label="Password"
                type="password"
                autoComplete="current-password"
                fullWidth
                required
                error={Boolean(errors.password)}
                helperText={errors.password?.message}
                {...register('password')}
              />

              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={isLoading}
                sx={{ mt: 0.5 }}
              >
                {isLoading ? 'Signing in...' : 'Sign In'}
              </Button>
            </Stack>
          </Box>

          <Typography
            variant="body2"
            color="text.secondary"
            align="center"
            sx={{ mt: 3 }}
          >
            Don&apos;t have an account?{' '}
            <Link component={RouterLink} to="/signup" sx={{ fontWeight: 600 }}>
              Create one
            </Link>
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
