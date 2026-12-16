import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Divider,
  Grid,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { Download } from 'lucide-react';
import FormDialog from '../../components/FormDialog';
import StatusChip from '../../components/StatusChip';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { useGetAppointmentQuery } from './appointmentsApi';
import {
  useCreateDoctorNoteMutation,
  useCreatePrescriptionMutation,
  useGetDoctorNoteQuery,
  useGetPrescriptionByAppointmentQuery,
  useUpdateDoctorNoteMutation,
  useUpdatePrescriptionMutation,
} from '../prescriptions/prescriptionsApi';
import {
  useCreateLabReportMutation,
  useGetLabReportsQuery,
  useGetLabTestsQuery,
} from '../lab/labApi';
import { showSnackbar } from '../ui/uiSlice';
import { extractApiErrorMessage } from '../../utils/errorHelpers';
import { formatDateTime } from '../../utils/formatters';
import type { Appointment } from '../../types';

const noteSchema = z.object({
  diagnosis: z.string().trim().min(1, 'Diagnosis is required'),
  notes: z.string().trim().min(1, 'Examination notes are required'),
});

const rxSchema = z.object({
  medications: z.string().trim().min(1, 'Medications are required'),
  instructions: z.string().trim(),
});

const orderLabSchema = z.object({
  test: z.string().min(1, 'Please choose a lab test'),
  result: z.string().trim(),
});

type NoteValues = z.infer<typeof noteSchema>;
type RxValues = z.infer<typeof rxSchema>;
type OrderLabValues = z.infer<typeof orderLabSchema>;

interface ConsultationDialogProps {
  appointment: Appointment | null;
  onClose: () => void;
}

export default function ConsultationDialog({
  appointment,
  onClose,
}: ConsultationDialogProps) {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const isDoctorOrAdmin = user?.role === 'DOCTOR' || user?.role === 'ADMIN';

  const [tab, setTab] = useState<'all' | 'notes' | 'rx' | 'lab'>('all');
  const [formError, setFormError] = useState('');

  const apptId = appointment?.id ?? 0;
  const open = Boolean(appointment);

  const { data: detail } = useGetAppointmentQuery(apptId, { skip: !open });
  const {
    data: existingNote,
    isLoading: loadingNote,
  } = useGetDoctorNoteQuery(apptId, { skip: !open });
  const {
    data: existingRx,
    isLoading: loadingRx,
  } = useGetPrescriptionByAppointmentQuery(apptId, { skip: !open });
  const { data: labReports = [], isLoading: loadingReports } = useGetLabReportsQuery(
    { appointmentId: apptId },
    { skip: !open }
  );
  const { data: labTests = [] } = useGetLabTestsQuery(undefined, { skip: !open });

  const [createNote, { isLoading: creatingNote }] = useCreateDoctorNoteMutation();
  const [updateNote, { isLoading: updatingNote }] = useUpdateDoctorNoteMutation();
  const [createRx, { isLoading: creatingRx }] = useCreatePrescriptionMutation();
  const [updateRx, { isLoading: updatingRx }] = useUpdatePrescriptionMutation();
  const [createLabReport, { isLoading: orderingLab }] = useCreateLabReportMutation();

  const noteForm = useForm<NoteValues>({
    resolver: zodResolver(noteSchema),
    defaultValues: { diagnosis: '', notes: '' },
  });

  const rxForm = useForm<RxValues>({
    resolver: zodResolver(rxSchema),
    defaultValues: { medications: '', instructions: '' },
  });

  const labForm = useForm<OrderLabValues>({
    resolver: zodResolver(orderLabSchema),
    defaultValues: { test: '', result: '' },
  });

  useEffect(() => {
    if (!open) return;
    setFormError('');
    setTab('all');
  }, [open, apptId]);

  useEffect(() => {
    if (existingNote) {
      noteForm.reset({
        diagnosis: existingNote.diagnosis || '',
        notes: existingNote.notes || '',
      });
    } else {
      noteForm.reset({ diagnosis: '', notes: '' });
    }
  }, [existingNote, noteForm]);

  useEffect(() => {
    if (existingRx) {
      rxForm.reset({
        medications: existingRx.medications || '',
        instructions: existingRx.instructions || '',
      });
    } else {
      rxForm.reset({ medications: '', instructions: '' });
    }
  }, [existingRx, rxForm]);

  if (!appointment) return null;

  const activeAppt = detail || appointment;
  const savingNote = creatingNote || updatingNote;
  const savingRx = creatingRx || updatingRx;

  async function onSaveNote(values: NoteValues) {
    setFormError('');
    try {
      if (existingNote) {
        await updateNote({ appointmentId: apptId, ...values }).unwrap();
      } else {
        await createNote({ appointmentId: apptId, ...values }).unwrap();
      }
      dispatch(showSnackbar({ message: 'Clinical notes saved.', severity: 'success' }));
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Failed to save clinical notes.'));
    }
  }

  async function onSaveRx(values: RxValues) {
    setFormError('');
    try {
      if (existingRx) {
        await updateRx({ appointmentId: apptId, ...values }).unwrap();
      } else {
        await createRx({ appointmentId: apptId, ...values }).unwrap();
      }
      dispatch(showSnackbar({ message: 'Prescription saved.', severity: 'success' }));
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Failed to save prescription.'));
    }
  }

  async function onOrderLab(values: OrderLabValues) {
    setFormError('');
    try {
      await createLabReport({
        appointment: apptId,
        test: Number(values.test),
        result: values.result,
        status: 'PENDING',
      }).unwrap();
      labForm.reset({ test: '', result: '' });
      dispatch(showSnackbar({ message: 'Lab test ordered.', severity: 'success' }));
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Failed to order lab test.'));
    }
  }

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={`Consultation Record #${activeAppt.id}`}
      subtitle={formatDateTime(activeAppt.date)}
      maxWidth="lg"
      actions={
        <Button onClick={onClose} variant="outlined" color="inherit">
          Close
        </Button>
      }
    >
      {/* Overview Banner */}
      <Box
        sx={{
          p: 2,
          mb: 2,
          borderRadius: 2,
          bgcolor: 'background.default',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Grid container spacing={2} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
              PATIENT
            </Typography>
            <Typography variant="body1" sx={{ fontWeight: 700 }}>
              {activeAppt.patient_info?.user?.username || `Patient #${activeAppt.patient}`}
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
              ATTENDING PHYSICIAN
            </Typography>
            <Typography variant="body1" sx={{ fontWeight: 700 }}>
              Dr. {activeAppt.doctor_info?.user?.username || `Doctor #${activeAppt.doctor}`}
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontWeight: 700, display: 'block' }}
            >
              STATUS
            </Typography>
            <Box sx={{ mt: 0.5 }}>
              <StatusChip status={activeAppt.status} />
            </Box>
          </Grid>
        </Grid>

        <Divider sx={{ my: 1.5 }} />
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
          CHIEF COMPLAINT
        </Typography>
        <Typography variant="body2" sx={{ mt: 0.25 }}>
          {activeAppt.problem || 'No chief complaint entered.'}
        </Typography>
      </Box>

      {/* Tabs */}
      <Tabs
        value={tab}
        onChange={(_e, val) => setTab(val)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ borderBottom: 1, borderColor: 'divider', mb: 2.5 }}
      >
        <Tab label="Full Overview" value="all" />
        <Tab label="Clinical Notes" value="notes" />
        <Tab label="Prescription" value="rx" />
        <Tab label={`Lab Tests (${labReports.length})`} value="lab" />
      </Tabs>

      {formError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {formError}
        </Alert>
      )}

      {loadingNote || loadingRx || loadingReports ? (
        <LoadingSpinner minHeight={180} />
      ) : (
        <Grid container spacing={2.5}>
          {(tab === 'all' || tab === 'notes') && (
            <Grid size={{ xs: 12, lg: tab === 'all' ? 4 : 12 }}>
              <Card sx={{ height: '100%' }}>
                <CardHeader
                  title="Clinical Notes & Diagnosis"
                  slotProps={{ title: { variant: 'subtitle1', fontWeight: 700 } }}
                />
                <Divider />
                <CardContent>
                  {isDoctorOrAdmin ? (
                    <Box
                      component="form"
                      onSubmit={noteForm.handleSubmit(onSaveNote)}
                      noValidate
                    >
                      <Stack spacing={2}>
                        <TextField
                          label="Diagnosis"
                          size="small"
                          fullWidth
                          required
                          error={Boolean(noteForm.formState.errors.diagnosis)}
                          helperText={noteForm.formState.errors.diagnosis?.message}
                          {...noteForm.register('diagnosis')}
                        />
                        <TextField
                          label="Examination Notes"
                          multiline
                          minRows={4}
                          size="small"
                          fullWidth
                          required
                          error={Boolean(noteForm.formState.errors.notes)}
                          helperText={noteForm.formState.errors.notes?.message}
                          {...noteForm.register('notes')}
                        />
                        <Button
                          type="submit"
                          variant="contained"
                          size="small"
                          disabled={savingNote}
                        >
                          {savingNote ? 'Saving...' : 'Save Clinical Notes'}
                        </Button>
                      </Stack>
                    </Box>
                  ) : existingNote ? (
                    <Stack spacing={1.5}>
                      <Box>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                          DIAGNOSIS
                        </Typography>
                        <Typography variant="body2" sx={{ mt: 0.25, fontWeight: 600 }}>
                          {existingNote.diagnosis}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                          NOTES
                        </Typography>
                        <Typography variant="body2" sx={{ mt: 0.25, whiteSpace: 'pre-wrap' }}>
                          {existingNote.notes}
                        </Typography>
                      </Box>
                    </Stack>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      No clinical notes recorded for this appointment.
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>
          )}

          {(tab === 'all' || tab === 'rx') && (
            <Grid size={{ xs: 12, lg: tab === 'all' ? 4 : 12 }}>
              <Card sx={{ height: '100%' }}>
                <CardHeader
                  title="Prescription"
                  slotProps={{ title: { variant: 'subtitle1', fontWeight: 700 } }}
                />
                <Divider />
                <CardContent>
                  {isDoctorOrAdmin ? (
                    <Box
                      component="form"
                      onSubmit={rxForm.handleSubmit(onSaveRx)}
                      noValidate
                    >
                      <Stack spacing={2}>
                        <TextField
                          label="Medications & Dosage"
                          multiline
                          minRows={3}
                          size="small"
                          fullWidth
                          required
                          error={Boolean(rxForm.formState.errors.medications)}
                          helperText={rxForm.formState.errors.medications?.message}
                          {...rxForm.register('medications')}
                        />
                        <TextField
                          label="Usage Instructions"
                          multiline
                          minRows={3}
                          size="small"
                          fullWidth
                          {...rxForm.register('instructions')}
                        />
                        <Button
                          type="submit"
                          variant="contained"
                          color="secondary"
                          size="small"
                          disabled={savingRx}
                        >
                          {savingRx ? 'Saving...' : 'Save Prescription'}
                        </Button>
                      </Stack>
                    </Box>
                  ) : existingRx ? (
                    <Stack spacing={1.5}>
                      <Box>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                          MEDICATIONS
                        </Typography>
                        <Typography variant="body2" sx={{ mt: 0.25, fontWeight: 600, whiteSpace: 'pre-wrap' }}>
                          {existingRx.medications}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                          INSTRUCTIONS
                        </Typography>
                        <Typography variant="body2" sx={{ mt: 0.25, whiteSpace: 'pre-wrap' }}>
                          {existingRx.instructions || 'No specific instructions.'}
                        </Typography>
                      </Box>
                    </Stack>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      No prescription recorded for this appointment.
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>
          )}

          {(tab === 'all' || tab === 'lab') && (
            <Grid size={{ xs: 12, lg: tab === 'all' ? 4 : 12 }}>
              <Card sx={{ height: '100%' }}>
                <CardHeader
                  title="Lab Diagnostics"
                  slotProps={{ title: { variant: 'subtitle1', fontWeight: 700 } }}
                />
                <Divider />
                <CardContent>
                  <Stack spacing={2}>
                    {labReports.length === 0 ? (
                      <Typography variant="body2" color="text.secondary">
                        No lab tests ordered for this appointment.
                      </Typography>
                    ) : (
                      <Stack spacing={1.25}>
                        {labReports.map((report) => (
                          <Box
                            key={report.id}
                            sx={{
                              p: 1.5,
                              borderRadius: 2,
                              border: '1px solid',
                              borderColor: 'divider',
                              bgcolor: 'background.default',
                            }}
                          >
                            <Box
                              sx={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 1,
                                flexWrap: 'wrap',
                              }}
                            >
                              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                {report.test_info?.name || `Test #${report.test}`}
                              </Typography>
                              <StatusChip status={report.status} />
                            </Box>
                            {report.result && (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{ mt: 0.75, display: 'block' }}
                              >
                                Findings: {report.result}
                              </Typography>
                            )}
                            {report.report_file_url && (
                              <Button
                                href={report.report_file_url}
                                target="_blank"
                                rel="noreferrer"
                                size="small"
                                startIcon={<Download size={14} />}
                                sx={{ mt: 1 }}
                              >
                                Download Report
                              </Button>
                            )}
                          </Box>
                        ))}
                      </Stack>
                    )}

                    {isDoctorOrAdmin && (
                      <>
                        <Divider />
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          Order New Lab Test
                        </Typography>
                        <Box
                          component="form"
                          onSubmit={labForm.handleSubmit(onOrderLab)}
                          noValidate
                        >
                          <Stack spacing={1.5}>
                            <Controller
                              name="test"
                              control={labForm.control}
                              render={({ field }) => (
                                <TextField
                                  select
                                  label="Lab Test"
                                  size="small"
                                  fullWidth
                                  required
                                  error={Boolean(labForm.formState.errors.test)}
                                  helperText={labForm.formState.errors.test?.message}
                                  {...field}
                                >
                                  <MenuItem value="">— Choose from catalog —</MenuItem>
                                  {labTests.map((t) => (
                                    <MenuItem key={t.id} value={String(t.id)}>
                                      {t.name} (Rs {Number(t.price).toFixed(2)})
                                    </MenuItem>
                                  ))}
                                </TextField>
                              )}
                            />
                            <TextField
                              label="Clinical Instructions"
                              size="small"
                              multiline
                              minRows={2}
                              fullWidth
                              {...labForm.register('result')}
                            />
                            <Button
                              type="submit"
                              variant="outlined"
                              size="small"
                              disabled={orderingLab}
                            >
                              {orderingLab ? 'Ordering...' : 'Confirm Lab Order'}
                            </Button>
                          </Stack>
                        </Box>
                      </>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          )}
        </Grid>
      )}
    </FormDialog>
  );
}
