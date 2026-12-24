import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { Pencil, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import PageHeader from '../components/PageHeader';
import DataTable, { type ColumnDef } from '../components/DataTable';
import StatusChip from '../components/StatusChip';
import FormDialog from '../components/FormDialog';
import ConfirmationDialog from '../components/ConfirmationDialog';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import {
  useCreateMedicineMutation,
  useCreateSaleMutation,
  useDeleteMedicineMutation,
  useGetMedicinesQuery,
  useGetSalesQuery,
  useUpdateMedicineMutation,
} from '../features/pharmacy/pharmacyApi';
import { useGetPrescriptionsQuery } from '../features/prescriptions/prescriptionsApi';
import { showSnackbar } from '../features/ui/uiSlice';
import { extractApiErrorMessage } from '../utils/errorHelpers';
import {
  formatCurrencyPKR,
  formatDate,
  formatDateTime,
  isMedicineExpired,
  isMedicineLowStock,
} from '../utils/formatters';
import type { Medicine, PharmacySale, Prescription } from '../types';

const medicineSchema = z.object({
  name: z.string().trim().min(1, 'Medicine name is required'),
  manufacturer: z.string().trim().min(1, 'Manufacturer is required'),
  price: z
    .string()
    .min(1, 'Price is required')
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 0, 'Price must be 0 or greater'),
  stock: z
    .string()
    .min(1, 'Stock is required')
    .refine(
      (v) => Number.isInteger(Number(v)) && Number(v) >= 0,
      'Stock must be a whole number >= 0'
    ),
  expiry_date: z.string().min(1, 'Expiry date is required'),
});

const saleSchema = z.object({
  prescription: z.string().min(1, 'Please select a prescription'),
  medicine: z.string().min(1, 'Please select a medicine'),
  quantity: z
    .string()
    .min(1, 'Quantity is required')
    .refine(
      (v) => Number.isInteger(Number(v)) && Number(v) >= 1,
      'Quantity must be at least 1'
    ),
});

type MedicineFormValues = z.infer<typeof medicineSchema>;
type SaleFormValues = z.infer<typeof saleSchema>;

function getMedicineStatus(m: Medicine): 'EXPIRED' | 'LOW_STOCK' | 'IN_STOCK' {
  if (isMedicineExpired(m.expiry_date)) return 'EXPIRED';
  if (isMedicineLowStock(m.stock)) return 'LOW_STOCK';
  return 'IN_STOCK';
}

export default function PharmacyPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const canManage = user?.role === 'ADMIN' || user?.role === 'PHARMACIST';
  const isAdmin = user?.role === 'ADMIN';

  const [tab, setTab] = useState<'inventory' | 'sales'>('inventory');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [medDialogOpen, setMedDialogOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<Medicine | null>(null);
  const [saleDialogOpen, setSaleDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Medicine | null>(null);
  const [formError, setFormError] = useState('');

  const {
    data: medicines = [],
    isLoading: loadingMeds,
    error: medsError,
    refetch: refetchMeds,
  } = useGetMedicinesQuery();
  const {
    data: sales = [],
    isLoading: loadingSales,
    error: salesError,
    refetch: refetchSales,
  } = useGetSalesQuery();
  const { data: prescriptions = [] } = useGetPrescriptionsQuery(undefined, {
    skip: !saleDialogOpen,
  });

  const [createMedicine, { isLoading: creatingMed }] = useCreateMedicineMutation();
  const [updateMedicine, { isLoading: updatingMed }] = useUpdateMedicineMutation();
  const [deleteMedicine, { isLoading: deletingMed }] = useDeleteMedicineMutation();
  const [createSale, { isLoading: creatingSale }] = useCreateSaleMutation();

  const medForm = useForm<MedicineFormValues>({
    resolver: zodResolver(medicineSchema),
    defaultValues: { name: '', manufacturer: '', price: '', stock: '', expiry_date: '' },
  });

  const saleForm = useForm<SaleFormValues>({
    resolver: zodResolver(saleSchema),
    defaultValues: { prescription: '', medicine: '', quantity: '1' },
  });

  const alertCount = useMemo(
    () =>
      medicines.filter(
        (m) => isMedicineExpired(m.expiry_date) || isMedicineLowStock(m.stock)
      ).length,
    [medicines]
  );

  const filteredMedicines = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medicines.filter((m) => {
      const st = getMedicineStatus(m);
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.manufacturer.toLowerCase().includes(q)
      );
    });
  }, [medicines, search, statusFilter]);

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sales;
    return sales.filter((s) => {
      const medName = s.medicine_info?.name?.toLowerCase() || '';
      const patient =
        s.prescription_info?.appointment_info?.patient_info?.user?.username?.toLowerCase() ||
        '';
      return (
        String(s.id).includes(q) ||
        String(s.prescription).includes(q) ||
        medName.includes(q) ||
        patient.includes(q)
      );
    });
  }, [sales, search]);

  function openAddMedicine() {
    setFormError('');
    setEditingMed(null);
    medForm.reset({ name: '', manufacturer: '', price: '', stock: '', expiry_date: '' });
    setMedDialogOpen(true);
  }

  function openEditMedicine(med: Medicine) {
    setFormError('');
    setEditingMed(med);
    medForm.reset({
      name: med.name,
      manufacturer: med.manufacturer,
      price: String(med.price),
      stock: String(med.stock),
      expiry_date: med.expiry_date,
    });
    setMedDialogOpen(true);
  }

  function openSaleModal() {
    setFormError('');
    saleForm.reset({ prescription: '', medicine: '', quantity: '1' });
    setSaleDialogOpen(true);
  }

  async function onSubmitMedicine(values: MedicineFormValues) {
    setFormError('');
    try {
      const payload = {
        name: values.name,
        manufacturer: values.manufacturer,
        price: values.price,
        stock: Number(values.stock),
        expiry_date: values.expiry_date,
      };
      if (editingMed) {
        await updateMedicine({ id: editingMed.id, ...payload }).unwrap();
        dispatch(showSnackbar({ message: 'Medicine updated.', severity: 'success' }));
      } else {
        await createMedicine(payload).unwrap();
        dispatch(showSnackbar({ message: 'Medicine added to inventory.', severity: 'success' }));
      }
      setMedDialogOpen(false);
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Failed to save medicine.'));
    }
  }

  async function onSubmitSale(values: SaleFormValues) {
    setFormError('');
    try {
      await createSale({
        prescription: Number(values.prescription),
        medicine: Number(values.medicine),
        quantity: Number(values.quantity),
      }).unwrap();
      dispatch(showSnackbar({ message: 'Pharmacy sale recorded.', severity: 'success' }));
      setSaleDialogOpen(false);
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Could not record sale.'));
    }
  }

  async function handleDeleteMedicine() {
    if (!deleteTarget) return;
    try {
      await deleteMedicine(deleteTarget.id).unwrap();
      dispatch(showSnackbar({ message: 'Medicine deleted.', severity: 'success' }));
      setDeleteTarget(null);
    } catch (err) {
      dispatch(
        showSnackbar({
          message: extractApiErrorMessage(err, 'Could not delete medicine.'),
          severity: 'error',
        })
      );
    }
  }

  const medicineColumns: ColumnDef<Medicine>[] = [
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
      label: 'Medicine',
      sortValue: (row) => row.name,
      render: (row) => (
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {row.name}
        </Typography>
      ),
    },
    {
      id: 'manufacturer',
      label: 'Manufacturer',
      sortValue: (row) => row.manufacturer,
      render: (row) => row.manufacturer,
    },
    {
      id: 'price',
      label: 'Price',
      sortValue: (row) => Number(row.price),
      render: (row) => formatCurrencyPKR(row.price),
    },
    {
      id: 'stock',
      label: 'Stock',
      sortValue: (row) => row.stock,
      render: (row) => (
        <Typography
          variant="body2"
          color={isMedicineLowStock(row.stock) ? 'warning.main' : 'text.primary'}
          sx={{ fontWeight: isMedicineLowStock(row.stock) ? 700 : 500 }}
        >
          {row.stock}
        </Typography>
      ),
    },
    {
      id: 'expiry',
      label: 'Expiry Date',
      sortValue: (row) => row.expiry_date,
      render: (row) => formatDate(row.expiry_date),
    },
    {
      id: 'status',
      label: 'Status',
      render: (row) => <StatusChip status={getMedicineStatus(row)} />,
    },
    ...(canManage
      ? [
          {
            id: 'actions',
            label: 'Actions',
            align: 'right' as const,
            render: (row: Medicine) => (
              <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<Pencil size={14} />}
                  onClick={() => openEditMedicine(row)}
                >
                  Edit
                </Button>
                {isAdmin && (
                  <Button
                    size="small"
                    color="error"
                    variant="text"
                    startIcon={<Trash2 size={14} />}
                    onClick={() => setDeleteTarget(row)}
                  >
                    Delete
                  </Button>
                )}
              </Stack>
            ),
          },
        ]
      : []),
  ];

  const saleColumns: ColumnDef<PharmacySale>[] = [
    {
      id: 'id',
      label: '#',
      sortValue: (row) => row.id,
      render: (row) => `#${row.id}`,
    },
    {
      id: 'medicine',
      label: 'Medicine',
      render: (row) => (
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {row.medicine_info?.name || `Medicine #${row.medicine}`}
        </Typography>
      ),
    },
    {
      id: 'prescription',
      label: 'Prescription',
      render: (row) => {
        const patient =
          row.prescription_info?.appointment_info?.patient_info?.user?.username;
        return `Rx #${row.prescription}${patient ? ` — ${patient}` : ''}`;
      },
    },
    {
      id: 'quantity',
      label: 'Qty',
      sortValue: (row) => row.quantity,
      render: (row) => row.quantity,
    },
    {
      id: 'total_price',
      label: 'Total',
      sortValue: (row) => Number(row.total_price),
      render: (row) => (
        <Typography variant="body2" sx={{ fontWeight: 700 }}>
          {formatCurrencyPKR(row.total_price)}
        </Typography>
      ),
    },
    {
      id: 'sold_at',
      label: 'Sold At',
      sortValue: (row) => new Date(row.sold_at).getTime(),
      render: (row) => formatDateTime(row.sold_at),
    },
  ];

  const savingMed = creatingMed || updatingMed;

  return (
    <DashboardLayout title="Pharmacy">
      <PageHeader
        title="Pharmacy & Dispensing"
        subtitle="Manage medicine stock, expiry alerts, and prescription sales"
        actions={
          <>
            {canManage && (
              <Button
                variant="contained"
                startIcon={<Plus size={16} />}
                onClick={openAddMedicine}
              >
                Add Medicine
              </Button>
            )}
            <Button
              variant="outlined"
              startIcon={<ShoppingBag size={16} />}
              onClick={openSaleModal}
            >
              Record Sale
            </Button>
          </>
        }
      />

      {alertCount > 0 && (
        <Alert severity="warning" sx={{ mb: 2.5, borderRadius: 2 }}>
          <strong>{alertCount}</strong> medicine{alertCount > 1 ? 's' : ''} are
          expired or running low on stock (10 units or fewer).
        </Alert>
      )}

      <Tabs
        value={tab}
        onChange={(_e, val) => {
          setTab(val);
          setSearch('');
        }}
        sx={{ borderBottom: 1, borderColor: 'divider', mb: 2.5 }}
      >
        <Tab label={`Medicine Inventory (${medicines.length})`} value="inventory" />
        <Tab label={`Dispensing Records (${sales.length})`} value="sales" />
      </Tabs>

      {tab === 'inventory' ? (
        <DataTable
          rows={filteredMedicines}
          columns={medicineColumns}
          getRowId={(row) => row.id}
          loading={loadingMeds}
          error={
            medsError ? extractApiErrorMessage(medsError, 'Failed to load medicines.') : null
          }
          onRetry={refetchMeds}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search medicine or manufacturer..."
          emptyTitle="No medicines found"
          filters={
            <TextField
              select
              size="small"
              label="Stock Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              sx={{ minWidth: { xs: '100%', sm: 170 } }}
            >
              <MenuItem value="ALL">All Statuses</MenuItem>
              <MenuItem value="IN_STOCK">In Stock</MenuItem>
              <MenuItem value="LOW_STOCK">Low Stock</MenuItem>
              <MenuItem value="EXPIRED">Expired</MenuItem>
            </TextField>
          }
        />
      ) : (
        <DataTable
          rows={filteredSales}
          columns={saleColumns}
          getRowId={(row) => row.id}
          loading={loadingSales}
          error={
            salesError ? extractApiErrorMessage(salesError, 'Failed to load sales.') : null
          }
          onRetry={refetchSales}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by medicine, prescription ID, or patient..."
          emptyTitle="No sales recorded yet"
        />
      )}

      {/* Add / Edit Medicine Dialog */}
      <FormDialog
        open={medDialogOpen}
        onClose={() => setMedDialogOpen(false)}
        title={editingMed ? `Edit Medicine: ${editingMed.name}` : 'Add Medicine'}
        actions={
          <>
            <Button onClick={() => setMedDialogOpen(false)} color="inherit" disabled={savingMed}>
              Cancel
            </Button>
            <Button type="submit" form="medicine-form" variant="contained" disabled={savingMed}>
              {savingMed ? 'Saving...' : editingMed ? 'Save Changes' : 'Add Medicine'}
            </Button>
          </>
        }
      >
        <Box
          component="form"
          id="medicine-form"
          onSubmit={medForm.handleSubmit(onSubmitMedicine)}
          noValidate
        >
          <Stack spacing={2}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              label="Medicine Name"
              fullWidth
              required
              error={Boolean(medForm.formState.errors.name)}
              helperText={medForm.formState.errors.name?.message}
              {...medForm.register('name')}
            />
            <TextField
              label="Manufacturer"
              fullWidth
              required
              error={Boolean(medForm.formState.errors.manufacturer)}
              helperText={medForm.formState.errors.manufacturer?.message}
              {...medForm.register('manufacturer')}
            />
            <TextField
              label="Price (PKR)"
              type="number"
              fullWidth
              required
              slotProps={{ htmlInput: { step: '0.01', min: '0' } }}
              error={Boolean(medForm.formState.errors.price)}
              helperText={medForm.formState.errors.price?.message}
              {...medForm.register('price')}
            />
            <TextField
              label="Stock (Units)"
              type="number"
              fullWidth
              required
              slotProps={{ htmlInput: { min: '0' } }}
              error={Boolean(medForm.formState.errors.stock)}
              helperText={medForm.formState.errors.stock?.message}
              {...medForm.register('stock')}
            />
            <TextField
              label="Expiry Date"
              type="date"
              fullWidth
              required
              slotProps={{ inputLabel: { shrink: true } }}
              error={Boolean(medForm.formState.errors.expiry_date)}
              helperText={medForm.formState.errors.expiry_date?.message}
              {...medForm.register('expiry_date')}
            />
          </Stack>
        </Box>
      </FormDialog>

      {/* Record Sale Dialog */}
      <FormDialog
        open={saleDialogOpen}
        onClose={() => setSaleDialogOpen(false)}
        title="Record Pharmacy Sale"
        subtitle="Dispense medicine linked to a prescription"
        actions={
          <>
            <Button onClick={() => setSaleDialogOpen(false)} color="inherit" disabled={creatingSale}>
              Cancel
            </Button>
            <Button type="submit" form="sale-form" variant="contained" disabled={creatingSale}>
              {creatingSale ? 'Recording...' : 'Record Sale'}
            </Button>
          </>
        }
      >
        <Box
          component="form"
          id="sale-form"
          onSubmit={saleForm.handleSubmit(onSubmitSale)}
          noValidate
        >
          <Stack spacing={2}>
            {formError && <Alert severity="error">{formError}</Alert>}

            <Controller
              name="prescription"
              control={saleForm.control}
              render={({ field }) => {
                const selectedRx =
                  prescriptions.find((p) => String(p.id) === field.value) || null;
                return (
                  <Autocomplete<Prescription>
                    options={prescriptions}
                    value={selectedRx}
                    onChange={(_e, val) => field.onChange(val ? String(val.id) : '')}
                    getOptionLabel={(p) =>
                      `Rx #${p.id} (Appt #${p.appointment}) — ${
                        p.appointment_info?.patient_info?.user?.username || 'Patient'
                      }`
                    }
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Prescription"
                        required
                        error={Boolean(saleForm.formState.errors.prescription)}
                        helperText={saleForm.formState.errors.prescription?.message}
                      />
                    )}
                  />
                );
              }}
            />

            <Controller
              name="medicine"
              control={saleForm.control}
              render={({ field }) => (
                <TextField
                  select
                  label="Medicine"
                  fullWidth
                  required
                  error={Boolean(saleForm.formState.errors.medicine)}
                  helperText={saleForm.formState.errors.medicine?.message}
                  {...field}
                >
                  <MenuItem value="">— Choose medicine —</MenuItem>
                  {medicines.map((m) => (
                    <MenuItem key={m.id} value={String(m.id)}>
                      {m.name} — Stock: {m.stock} ({formatCurrencyPKR(m.price)})
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />

            <TextField
              label="Quantity"
              type="number"
              fullWidth
              required
              slotProps={{ htmlInput: { min: '1' } }}
              error={Boolean(saleForm.formState.errors.quantity)}
              helperText={saleForm.formState.errors.quantity?.message}
              {...saleForm.register('quantity')}
            />
          </Stack>
        </Box>
      </FormDialog>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete Medicine"
        message={`Delete "${deleteTarget?.name}" from pharmacy inventory?`}
        confirmLabel="Delete"
        loading={deletingMed}
        onConfirm={handleDeleteMedicine}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
