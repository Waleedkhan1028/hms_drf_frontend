import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Alert, Box, Button, MenuItem, Stack, TextField } from '@mui/material';
import FormDialog from '../../components/FormDialog';
import { useAppDispatch } from '../../app/hooks';
import { useGetDoctorsQuery } from '../doctors/doctorsApi';
import { useCreateAppointmentMutation } from './appointmentsApi';
import { showSnackbar } from '../ui/uiSlice';
import { extractApiErrorMessage } from '../../utils/errorHelpers';

const bookSchema = z.object({
  doctor: z.string().min(1, 'Please select a doctor'),
  date: z
    .string()
    .min(1, 'Date and time are required')
    .refine((val) => new Date(val).getTime() > Date.now(), {
      message: 'Appointment date must be in the future',
    }),
  problem: z.string().trim().min(3, 'Please describe your symptoms or reason'),
});

type BookFormValues = z.infer<typeof bookSchema>;

interface BookAppointmentDialogProps {
  open: boolean;
  onClose: () => void;
}

export default function BookAppointmentDialog({
  open,
  onClose,
}: BookAppointmentDialogProps) {
  const dispatch = useAppDispatch();
  const { data: doctors = [], isLoading: loadingDoctors } = useGetDoctorsQuery(
    undefined,
    { skip: !open }
  );
  const [createAppointment, { isLoading }] = useCreateAppointmentMutation();
  const [serverError, setServerError] = useState('');

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BookFormValues>({
    resolver: zodResolver(bookSchema),
    defaultValues: { doctor: '', date: '', problem: '' },
  });

  function handleClose() {
    reset();
    setServerError('');
    onClose();
  }

  async function onSubmit(values: BookFormValues) {
    setServerError('');
    try {
      await createAppointment({
        doctor: Number(values.doctor),
        date: new Date(values.date).toISOString(),
        problem: values.problem,
      }).unwrap();
      dispatch(
        showSnackbar({ message: 'Appointment booked successfully!', severity: 'success' })
      );
      handleClose();
    } catch (err) {
      setServerError(extractApiErrorMessage(err, 'Could not book appointment.'));
    }
  }

  return (
    <FormDialog
      open={open}
      onClose={handleClose}
      title="Book Appointment"
      subtitle="Schedule a visit with an available doctor"
      actions={
        <>
          <Button onClick={handleClose} color="inherit" disabled={isLoading}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="book-appointment-form"
            variant="contained"
            disabled={isLoading}
          >
            {isLoading ? 'Booking...' : 'Confirm Booking'}
          </Button>
        </>
      }
    >
      <Box
        component="form"
        id="book-appointment-form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
      >
        <Stack spacing={2}>
          {serverError && <Alert severity="error">{serverError}</Alert>}

          <Controller
            name="doctor"
            control={control}
            render={({ field }) => (
              <TextField
                select
                label="Select Doctor"
                fullWidth
                required
                disabled={loadingDoctors}
                error={Boolean(errors.doctor)}
                helperText={errors.doctor?.message}
                {...field}
              >
                <MenuItem value="">— Choose a doctor —</MenuItem>
                {doctors.map((doc) => (
                  <MenuItem key={doc.id} value={String(doc.id)}>
                    Dr. {doc.user?.username} — {doc.specialization || 'General'}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />

          <TextField
            label="Date & Time"
            type="datetime-local"
            fullWidth
            required
            slotProps={{ inputLabel: { shrink: true } }}
            error={Boolean(errors.date)}
            helperText={errors.date?.message}
            {...register('date')}
          />

          <TextField
            label="Symptoms / Reason for Visit"
            multiline
            minRows={3}
            fullWidth
            required
            placeholder="Describe your symptoms or consultation reason..."
            error={Boolean(errors.problem)}
            helperText={errors.problem?.message}
            {...register('problem')}
          />
        </Stack>
      </Box>
    </FormDialog>
  );
}
