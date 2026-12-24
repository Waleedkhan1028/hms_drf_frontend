import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Divider,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { Download, FlaskConical, Pencil, Plus, Trash2 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import PageHeader from '../components/PageHeader';
import DataTable, { type ColumnDef } from '../components/DataTable';
import StatusChip from '../components/StatusChip';
import FormDialog from '../components/FormDialog';
import ConfirmationDialog from '../components/ConfirmationDialog';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { useGetAppointmentsQuery } from '../features/appointments/appointmentsApi';
import {
  useCreateLabReportMutation,
  useCreateLabTestMutation,
  useDeleteLabTestMutation,
  useGetLabReportsQuery,
  useGetLabTestsQuery,
  useUpdateLabReportMutation,
  useUpdateLabTestMutation,
} from '../features/lab/labApi';
import { showSnackbar } from '../features/ui/uiSlice';
import { extractApiErrorMessage } from '../utils/errorHelpers';
import { formatDate } from '../utils/formatters';
import type { Appointment, LabReport, LabReportStatus, LabTest } from '../types';

const labTestSchema = z.object({
  name: z.string().trim().min(1, 'Test name is required'),
  description: z.string().trim(),
  price: z
    .string()
    .min(1, 'Price is required')
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 0, 'Price must be >= 0'),
});

const createReportSchema = z.object({
  appointment: z.string().min(1, 'Please select an appointment'),
  test: z.string().min(1, 'Please choose a lab test'),
  result: z.string().trim(),
  status: z.enum(['PENDING', 'COMPLETED']),
});

type LabTestFormValues = z.infer<typeof labTestSchema>;
type CreateReportFormValues = z.infer<typeof createReportSchema>;

export default function LabReportsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const canManageLab = user?.role === 'LAB_TECH' || user?.role === 'ADMIN';
  const isAdmin = user?.role === 'ADMIN';

  const [statusTab, setStatusTab] = useState<'ALL' | 'PENDING' | 'COMPLETED'>('ALL');
  const [search, setSearch] = useState('');

  // Dialog states
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [testFormOpen, setTestFormOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<LabTest | null>(null);
  const [deleteTestTarget, setDeleteTestTarget] = useState<LabTest | null>(null);

  const [createReportOpen, setCreateReportOpen] = useState(false);
  const [editReportTarget, setEditReportTarget] = useState<LabReport | null>(null);
  const [editResult, setEditResult] = useState('');
  const [editStatus, setEditStatus] = useState<LabReportStatus>('PENDING');
  const [editFile, setEditFile] = useState<File | null>(null);
  const [formError, setFormError] = useState('');

  const {
    data: reports = [],
    isLoading: loadingReports,
    error: reportsError,
    refetch: refetchReports,
  } = useGetLabReportsQuery();
  const { data: tests = [], isLoading: loadingTests } = useGetLabTestsQuery(undefined, {
    skip: !canManageLab,
  });
  const { data: appointments = [] } = useGetAppointmentsQuery(undefined, {
    skip: !createReportOpen,
  });

  const [createTest, { isLoading: creatingTest }] = useCreateLabTestMutation();
  const [updateTest, { isLoading: updatingTest }] = useUpdateLabTestMutation();
  const [deleteTest, { isLoading: deletingTest }] = useDeleteLabTestMutation();
  const [createReport, { isLoading: creatingReport }] = useCreateLabReportMutation();
  const [updateReport, { isLoading: updatingReport }] = useUpdateLabReportMutation();

  const testForm = useForm<LabTestFormValues>({
    resolver: zodResolver(labTestSchema),
    defaultValues: { name: '', description: '', price: '' },
  });

  const reportForm = useForm<CreateReportFormValues>({
    resolver: zodResolver(createReportSchema),
    defaultValues: { appointment: '', test: '', result: '', status: 'PENDING' },
  });

  const counts = useMemo(
    () => ({
      all: reports.length,
      pending: reports.filter((r) => r.status === 'PENDING').length,
      completed: reports.filter((r) => r.status === 'COMPLETED').length,
    }),
    [reports]
  );

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (statusTab !== 'ALL' && r.status !== statusTab) return false;
      if (!q) return true;
      const testName = r.test_info?.name?.toLowerCase() || '';
      const patient = r.appointment_info?.patient_info?.user?.username?.toLowerCase() || '';
      const doctor = r.appointment_info?.doctor_info?.user?.username?.toLowerCase() || '';
      return (
        String(r.id).includes(q) ||
        testName.includes(q) ||
        patient.includes(q) ||
        doctor.includes(q) ||
        (r.result || '').toLowerCase().includes(q)
      );
    });
  }, [reports, statusTab, search]);

  function openAddTest() {
    setFormError('');
    setEditingTest(null);
    testForm.reset({ name: '', description: '', price: '' });
    setTestFormOpen(true);
  }

  function openEditTest(test: LabTest) {
    setFormError('');
    setEditingTest(test);
    testForm.reset({
      name: test.name,
      description: test.description || '',
      price: String(test.price),
    });
    setTestFormOpen(true);
  }

  function openCreateReport() {
    setFormError('');
    reportForm.reset({ appointment: '', test: '', result: '', status: 'PENDING' });
    setCreateReportOpen(true);
  }

  function openEditReport(report: LabReport) {
    setFormError('');
    setEditReportTarget(report);
    setEditResult(report.result || '');
    setEditStatus(report.status);
    setEditFile(null);
  }

  async function onSubmitTest(values: LabTestFormValues) {
    setFormError('');
    try {
      if (editingTest) {
        await updateTest({ id: editingTest.id, ...values }).unwrap();
        dispatch(showSnackbar({ message: 'Lab test updated.', severity: 'success' }));
      } else {
        await createTest(values).unwrap();
        dispatch(showSnackbar({ message: 'Lab test added to catalog.', severity: 'success' }));
      }
      setTestFormOpen(false);
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Could not save lab test.'));
    }
  }

  async function handleDeleteTest() {
    if (!deleteTestTarget) return;
    try {
      await deleteTest(deleteTestTarget.id).unwrap();
      dispatch(showSnackbar({ message: 'Lab test removed.', severity: 'success' }));
      setDeleteTestTarget(null);
    } catch (err) {
      dispatch(
        showSnackbar({
          message: extractApiErrorMessage(err, 'Could not delete lab test.'),
          severity: 'error',
        })
      );
    }
  }

  async function onSubmitCreateReport(values: CreateReportFormValues) {
    setFormError('');
    try {
      await createReport({
        appointment: Number(values.appointment),
        test: Number(values.test),
        result: values.result,
        status: values.status,
      }).unwrap();
      dispatch(showSnackbar({ message: 'Lab report created.', severity: 'success' }));
      setCreateReportOpen(false);
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Could not create report.'));
    }
  }

  async function onSubmitEditReport(e: React.FormEvent) {
    e.preventDefault();
    if (!editReportTarget) return;
    setFormError('');
    try {
      const formData = new FormData();
      formData.append('result', editResult);
      formData.append('status', editStatus);
      if (editFile) formData.append('report_file', editFile);
      await updateReport({ id: editReportTarget.id, formData }).unwrap();
      dispatch(showSnackbar({ message: 'Lab report updated.', severity: 'success' }));
      setEditReportTarget(null);
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Failed to update report.'));
    }
  }

  const columns: ColumnDef<LabReport>[] = [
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
      id: 'test',
      label: 'Test',
      sortValue: (row) => row.test_info?.name || '',
      render: (row) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {row.test_info?.name || `Test #${row.test}`}
          </Typography>
          {row.test_info?.price && (
            <Typography variant="caption" color="primary.main" sx={{ fontWeight: 600 }}>
              Rs {Number(row.test_info.price).toFixed(2)}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      id: 'patient',
      label: 'Patient / Doctor',
      render: (row) => (
        <Box>
          <Typography variant="body2">
            {row.appointment_info?.patient_info?.user?.username || `Appt #${row.appointment}`}
          </Typography>
          {row.appointment_info?.doctor_info?.user?.username && (
            <Typography variant="caption" color="text.secondary">
              Dr. {row.appointment_info.doctor_info.user.username}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      id: 'result',
      label: 'Findings',
      render: (row) => (
        <Typography
          variant="body2"
          color={row.result ? 'text.primary' : 'text.secondary'}
          sx={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
        >
          {row.result || '— pending —'}
        </Typography>
      ),
    },
    {
      id: 'date',
      label: 'Order Date',
      sortValue: (row) => new Date(row.report_date).getTime(),
      render: (row) => formatDate(row.report_date),
    },
    {
      id: 'status',
      label: 'Status',
      sortValue: (row) => row.status,
      render: (row) => <StatusChip status={row.status} />,
    },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {row.report_file_url && (
            <Button
              href={row.report_file_url}
              target="_blank"
              rel="noreferrer"
              size="small"
              color="secondary"
              variant="contained"
              startIcon={<Download size={14} />}
            >
              Download
            </Button>
          )}
          {canManageLab && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<Pencil size={14} />}
              onClick={() => openEditReport(row)}
            >
              Edit
            </Button>
          )}
        </Stack>
      ),
    },
  ];

  const savingTest = creatingTest || updatingTest;

  return (
    <DashboardLayout title="Lab Reports">
      <PageHeader
        title="Lab Diagnostics & Reports"
        subtitle="Track lab orders, enter clinical findings, and manage available lab tests"
        actions={
          canManageLab ? (
            <>
              <Button
                variant="outlined"
                startIcon={<FlaskConical size={16} />}
                onClick={() => setCatalogOpen(true)}
              >
                Manage Test Catalog
              </Button>
              {isAdmin && (
                <Button
                  variant="contained"
                  startIcon={<Plus size={16} />}
                  onClick={openCreateReport}
                >
                  Create Report
                </Button>
              )}
            </>
          ) : undefined
        }
      />

      <Tabs
        value={statusTab}
        onChange={(_e, val) => setStatusTab(val)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ borderBottom: 1, borderColor: 'divider', mb: 2.5 }}
      >
        <Tab label={`All Reports (${counts.all})`} value="ALL" />
        <Tab label={`Pending (${counts.pending})`} value="PENDING" />
        <Tab label={`Completed (${counts.completed})`} value="COMPLETED" />
      </Tabs>

      <DataTable
        rows={filteredReports}
        columns={columns}
        getRowId={(row) => row.id}
        loading={loadingReports}
        error={
          reportsError
            ? extractApiErrorMessage(reportsError, 'Failed to load lab reports.')
            : null
        }
        onRetry={refetchReports}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by test name, patient, doctor, or findings..."
        emptyTitle="No lab reports found"
      />

      {/* Manage Lab Tests Catalog Dialog */}
      <FormDialog
        open={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        title="Lab Test Catalog"
        subtitle="Available diagnostic tests for doctors to order"
        maxWidth="md"
        actions={
          <>
            <Button onClick={() => setCatalogOpen(false)} color="inherit">
              Close
            </Button>
            <Button
              variant="contained"
              startIcon={<Plus size={16} />}
              onClick={openAddTest}
            >
              Add New Test
            </Button>
          </>
        }
      >
        <DataTable
          rows={tests}
          getRowId={(row) => row.id}
          loading={loadingTests}
          emptyTitle="No lab tests in catalog yet"
          columns={[
            { id: 'id', label: '#', render: (r) => `#${r.id}` },
            {
              id: 'name',
              label: 'Test Name',
              render: (r) => (
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {r.name}
                </Typography>
              ),
            },
            {
              id: 'description',
              label: 'Description',
              render: (r) => r.description || '—',
            },
            {
              id: 'price',
              label: 'Price',
              render: (r) => `Rs ${Number(r.price).toFixed(2)}`,
            },
            {
              id: 'actions',
              label: 'Actions',
              align: 'right',
              render: (r) => (
                <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => openEditTest(r)}
                  >
                    Edit
                  </Button>
                  {isAdmin && (
                    <Button
                      size="small"
                      color="error"
                      variant="text"
                      onClick={() => setDeleteTestTarget(r)}
                    >
                      <Trash2 size={14} />
                    </Button>
                  )}
                </Stack>
              ),
            },
          ]}
        />
      </FormDialog>

      {/* Add / Edit Lab Test Dialog (sibling, never nested inside another card!) */}
      <FormDialog
        open={testFormOpen}
        onClose={() => setTestFormOpen(false)}
        title={editingTest ? `Edit Lab Test: ${editingTest.name}` : 'Add New Lab Test'}
        actions={
          <>
            <Button onClick={() => setTestFormOpen(false)} color="inherit" disabled={savingTest}>
              Cancel
            </Button>
            <Button type="submit" form="lab-test-form" variant="contained" disabled={savingTest}>
              {savingTest ? 'Saving...' : editingTest ? 'Save Changes' : 'Add Test'}
            </Button>
          </>
        }
      >
        <Box
          component="form"
          id="lab-test-form"
          onSubmit={testForm.handleSubmit(onSubmitTest)}
          noValidate
        >
          <Stack spacing={2}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              label="Test Name"
              placeholder="e.g. Complete Blood Count (CBC)"
              fullWidth
              required
              error={Boolean(testForm.formState.errors.name)}
              helperText={testForm.formState.errors.name?.message}
              {...testForm.register('name')}
            />
            <TextField
              label="Description"
              multiline
              minRows={3}
              fullWidth
              {...testForm.register('description')}
            />
            <TextField
              label="Price (Rs)"
              type="number"
              fullWidth
              required
              slotProps={{ htmlInput: { step: '0.01', min: '0' } }}
              error={Boolean(testForm.formState.errors.price)}
              helperText={testForm.formState.errors.price?.message}
              {...testForm.register('price')}
            />
          </Stack>
        </Box>
      </FormDialog>

      {/* Create Report Dialog */}
      <FormDialog
        open={createReportOpen}
        onClose={() => setCreateReportOpen(false)}
        title="Create Lab Report / Order"
        actions={
          <>
            <Button
              onClick={() => setCreateReportOpen(false)}
              color="inherit"
              disabled={creatingReport}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="create-report-form"
              variant="contained"
              disabled={creatingReport}
            >
              {creatingReport ? 'Creating...' : 'Create Report'}
            </Button>
          </>
        }
      >
        <Box
          component="form"
          id="create-report-form"
          onSubmit={reportForm.handleSubmit(onSubmitCreateReport)}
          noValidate
        >
          <Stack spacing={2}>
            {formError && <Alert severity="error">{formError}</Alert>}

            <Controller
              name="appointment"
              control={reportForm.control}
              render={({ field }) => {
                const selectedAppt =
                  appointments.find((a) => String(a.id) === field.value) || null;
                return (
                  <Autocomplete<Appointment>
                    options={appointments}
                    value={selectedAppt}
                    onChange={(_e, val) => field.onChange(val ? String(val.id) : '')}
                    getOptionLabel={(a) =>
                      `Appointment #${a.id} — ${
                        a.patient_info?.user?.username || 'Patient'
                      } (Dr. ${a.doctor_info?.user?.username || 'Doctor'})`
                    }
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Appointment"
                        required
                        error={Boolean(reportForm.formState.errors.appointment)}
                        helperText={reportForm.formState.errors.appointment?.message}
                      />
                    )}
                  />
                );
              }}
            />

            <Controller
              name="test"
              control={reportForm.control}
              render={({ field }) => (
                <TextField
                  select
                  label="Lab Test"
                  fullWidth
                  required
                  error={Boolean(reportForm.formState.errors.test)}
                  helperText={reportForm.formState.errors.test?.message}
                  {...field}
                >
                  <MenuItem value="">— Choose a test —</MenuItem>
                  {tests.map((t) => (
                    <MenuItem key={t.id} value={String(t.id)}>
                      {t.name} (Rs {Number(t.price).toFixed(2)})
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />

            <TextField
              label="Result Notes"
              multiline
              minRows={3}
              fullWidth
              {...reportForm.register('result')}
            />

            <Controller
              name="status"
              control={reportForm.control}
              render={({ field }) => (
                <TextField select label="Status" fullWidth {...field}>
                  <MenuItem value="PENDING">Pending</MenuItem>
                  <MenuItem value="COMPLETED">Completed</MenuItem>
                </TextField>
              )}
            />
          </Stack>
        </Box>
      </FormDialog>

      {/* Edit Report Dialog (Doctor / Admin) */}
      <FormDialog
        open={Boolean(editReportTarget)}
        onClose={() => setEditReportTarget(null)}
        title={`Update Report #${editReportTarget?.id || ''}`}
        subtitle={editReportTarget?.test_info?.name}
        actions={
          <>
            <Button
              onClick={() => setEditReportTarget(null)}
              color="inherit"
              disabled={updatingReport}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="edit-report-form"
              variant="contained"
              disabled={updatingReport}
            >
              {updatingReport ? 'Saving...' : 'Save Changes'}
            </Button>
          </>
        }
      >
        <Box component="form" id="edit-report-form" onSubmit={onSubmitEditReport}>
          <Stack spacing={2}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              label="Result Findings"
              multiline
              minRows={4}
              fullWidth
              value={editResult}
              onChange={(e) => setEditResult(e.target.value)}
            />
            <TextField
              select
              label="Status"
              fullWidth
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as LabReportStatus)}
            >
              <MenuItem value="PENDING">Pending</MenuItem>
              <MenuItem value="COMPLETED">Completed</MenuItem>
            </TextField>
            <Divider />
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ mb: 1, fontWeight: 600, display: 'block' }}>
                Attach / Replace Report File (PDF or Image)
              </Typography>
              <Button variant="outlined" component="label" size="small">
                {editFile ? editFile.name : 'Choose File'}
                <input
                  type="file"
                  hidden
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => setEditFile(e.target.files?.[0] || null)}
                />
              </Button>
            </Box>
          </Stack>
        </Box>
      </FormDialog>

      <ConfirmationDialog
        open={Boolean(deleteTestTarget)}
        title="Delete Lab Test"
        message={`Remove "${deleteTestTarget?.name}" from the lab test catalog?`}
        confirmLabel="Delete"
        loading={deletingTest}
        onConfirm={handleDeleteTest}
        onCancel={() => setDeleteTestTarget(null)}
      />
    </DashboardLayout>
  );
}
