import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Avatar,
  Button,
  Card,
  CardContent,
  CardHeader,
  Divider,
  Grid,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import {
  AlertTriangle,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  FlaskConical,
  Pill,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppSelector } from '../app/hooks';
import DashboardLayout from '../layouts/DashboardLayout';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import StatusChip from '../components/StatusChip';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { useGetAppointmentsQuery } from '../features/appointments/appointmentsApi';
import { useGetPatientsQuery } from '../features/patients/patientsApi';
import { useGetDoctorsQuery } from '../features/doctors/doctorsApi';
import { useGetPrescriptionsQuery } from '../features/prescriptions/prescriptionsApi';
import { useGetMedicinesQuery } from '../features/pharmacy/pharmacyApi';
import { useGetLabReportsQuery } from '../features/lab/labApi';
import { extractApiErrorMessage } from '../utils/errorHelpers';
import { formatDateTime, isMedicineExpired, isMedicineLowStock } from '../utils/formatters';

const STATUS_COLORS: Record<string, string> = {
  PENDING: '#d97706',
  APPROVED: '#0284c7',
  COMPLETED: '#16a34a',
  CANCELLED: '#dc2626',
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const role = user?.role ?? 'PATIENT';

  const {
    data: appointments = [],
    isLoading: loadingAppts,
    error: apptError,
    refetch: refetchAppts,
  } = useGetAppointmentsQuery();

  const { data: patients = [] } = useGetPatientsQuery(undefined, {
    skip: role === 'PATIENT',
  });
  const { data: doctors = [] } = useGetDoctorsQuery();
  const { data: prescriptions = [] } = useGetPrescriptionsQuery();
  const { data: medicines = [] } = useGetMedicinesQuery();
  const { data: labReports = [] } = useGetLabReportsQuery();

  const stats = useMemo(() => {
    const todayStr = new Date().toDateString();
    const todayCount = appointments.filter(
      (a) => new Date(a.date).toDateString() === todayStr
    ).length;

    const pending = appointments.filter((a) => a.status === 'PENDING').length;
    const approved = appointments.filter((a) => a.status === 'APPROVED').length;
    const completed = appointments.filter((a) => a.status === 'COMPLETED').length;
    const cancelled = appointments.filter((a) => a.status === 'CANCELLED').length;

    const lowOrExpiredMeds = medicines.filter(
      (m) => isMedicineExpired(m.expiry_date) || isMedicineLowStock(m.stock)
    ).length;

    const pendingLabs = labReports.filter((r) => r.status === 'PENDING').length;

    return {
      total: appointments.length,
      todayCount,
      pending,
      approved,
      completed,
      cancelled,
      lowOrExpiredMeds,
      pendingLabs,
    };
  }, [appointments, medicines, labReports]);

  const statusChartData = useMemo(
    () => [
      { name: 'Pending', value: stats.pending, color: STATUS_COLORS.PENDING },
      { name: 'Approved', value: stats.approved, color: STATUS_COLORS.APPROVED },
      { name: 'Completed', value: stats.completed, color: STATUS_COLORS.COMPLETED },
      { name: 'Cancelled', value: stats.cancelled, color: STATUS_COLORS.CANCELLED },
    ],
    [stats]
  );

  const trendChartData = useMemo(() => {
    const countsByDay = new Map<string, number>();
    const sorted = [...appointments].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    sorted.forEach((appt) => {
      const label = new Date(appt.date).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
      countsByDay.set(label, (countsByDay.get(label) ?? 0) + 1);
    });
    return Array.from(countsByDay.entries())
      .slice(-8)
      .map(([day, count]) => ({ day, count }));
  }, [appointments]);

  const upcomingAppointments = useMemo(() => {
    const active = appointments.filter(
      (a) => a.status === 'PENDING' || a.status === 'APPROVED'
    );
    return (active.length > 0 ? active : appointments).slice(0, 6);
  }, [appointments]);

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <DashboardLayout title="Dashboard">
      <PageHeader
        title={`${greeting}, ${user?.username || 'User'}`}
        subtitle={
          role === 'ADMIN'
            ? 'Hospital-wide overview across patients, doctors, appointments & pharmacy'
            : role === 'DOCTOR'
            ? 'Your schedule, consultations, prescriptions & diagnostics overview'
            : 'Track your appointments, prescriptions, doctors & lab reports'
        }
        actions={
          role === 'PATIENT' ? (
            <Button
              variant="contained"
              startIcon={<Calendar size={16} />}
              onClick={() => navigate('/appointments')}
            >
              Book Appointment
            </Button>
          ) : (
            <Button
              variant="outlined"
              startIcon={<Calendar size={16} />}
              onClick={() => navigate('/appointments')}
            >
              View Schedule
            </Button>
          )
        }
      />

      {apptError && (
        <ErrorState
          message={extractApiErrorMessage(apptError, 'Failed to load dashboard data.')}
          onRetry={refetchAppts}
        />
      )}

      {/* Role-specific KPI cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {role === 'ADMIN' && (
          <>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <StatCard
                title="Total Patients"
                value={patients.length}
                subtitle="Registered patient profiles"
                icon={<Users size={20} />}
                color="primary"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <StatCard
                title="Total Doctors"
                value={doctors.length}
                subtitle="Active medical staff"
                icon={<Stethoscope size={20} />}
                color="secondary"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <StatCard
                title="Total Appointments"
                value={stats.total}
                subtitle={`${stats.pending} pending review`}
                icon={<Calendar size={20} />}
                color="info"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <StatCard
                title="Pharmacy Alerts"
                value={stats.lowOrExpiredMeds}
                subtitle={`${medicines.length} total medicines`}
                icon={<AlertTriangle size={20} />}
                color={stats.lowOrExpiredMeds > 0 ? 'warning' : 'success'}
              />
            </Grid>
          </>
        )}

        {role === 'DOCTOR' && (
          <>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <StatCard
                title="Today's Visits"
                value={stats.todayCount}
                subtitle={`${stats.approved} approved overall`}
                icon={<CalendarCheck size={20} />}
                color="primary"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <StatCard
                title="Pending Requests"
                value={stats.pending}
                subtitle="Awaiting confirmation"
                icon={<Clock size={20} />}
                color="warning"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <StatCard
                title="Registered Patients"
                value={patients.length}
                subtitle={`${stats.completed} completed visits`}
                icon={<Users size={20} />}
                color="secondary"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <StatCard
                title="Prescriptions & Labs"
                value={prescriptions.length}
                subtitle={`${stats.pendingLabs} pending lab reports`}
                icon={<ClipboardList size={20} />}
                color="info"
              />
            </Grid>
          </>
        )}

        {role === 'PATIENT' && (
          <>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <StatCard
                title="Upcoming Visits"
                value={stats.pending + stats.approved}
                subtitle={`${stats.pending} pending · ${stats.approved} approved`}
                icon={<Calendar size={20} />}
                color="primary"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <StatCard
                title="Completed Visits"
                value={stats.completed}
                subtitle="Past consultations"
                icon={<CheckCircle2 size={20} />}
                color="success"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <StatCard
                title="Prescriptions"
                value={prescriptions.length}
                subtitle="Issued medications"
                icon={<Pill size={20} />}
                color="secondary"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <StatCard
                title="Lab Reports"
                value={labReports.length}
                subtitle={`${stats.pendingLabs} pending results`}
                icon={<FlaskConical size={20} />}
                color="info"
              />
            </Grid>
          </>
        )}
      </Grid>

      {/* Analytics Charts */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader
              title="Appointment Volume Trend"
              subheader="Appointments grouped by scheduled date"
              slotProps={{ title: { variant: 'h6' }, subheader: { variant: 'caption' } }}
            />
            <Divider />
            <CardContent sx={{ height: 280 }}>
              {loadingAppts ? (
                <LoadingSpinner minHeight={220} />
              ) : trendChartData.length === 0 ? (
                <EmptyState
                  title="No appointment data yet"
                  description="Trend analytics will appear once appointments are scheduled."
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Appointments" fill="#0369a1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader
              title="Appointment Status Breakdown"
              subheader={`Total: ${stats.total} appointments`}
              slotProps={{ title: { variant: 'h6' }, subheader: { variant: 'caption' } }}
            />
            <Divider />
            <CardContent sx={{ height: 280 }}>
              {loadingAppts ? (
                <LoadingSpinner minHeight={220} />
              ) : stats.total === 0 ? (
                <EmptyState
                  title="No status data"
                  description="Book or review appointments to view status distribution."
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusChartData.filter((d) => d.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {statusChartData
                        .filter((d) => d.value > 0)
                        .map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Bottom Panels: Upcoming Appointments + Role Summary */}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader
              title="Upcoming & Recent Appointments"
              action={
                <Button size="small" onClick={() => navigate('/appointments')}>
                  View All
                </Button>
              }
              slotProps={{ title: { variant: 'h6' } }}
            />
            <Divider />
            <CardContent sx={{ p: 0 }}>
              {loadingAppts ? (
                <LoadingSpinner minHeight={200} />
              ) : upcomingAppointments.length === 0 ? (
                <EmptyState
                  title="No appointments scheduled"
                  description="Appointments will show up here once booked."
                />
              ) : (
                <List disablePadding>
                  {upcomingAppointments.map((appt, index) => {
                    const personName =
                      role === 'PATIENT'
                        ? `Dr. ${appt.doctor_info?.user?.username || 'Doctor'}`
                        : appt.patient_info?.user?.username || `Patient #${appt.patient}`;
                    return (
                      <ListItem
                        key={appt.id}
                        divider={index < upcomingAppointments.length - 1}
                        sx={{ px: 2.5, py: 1.5, gap: 1.5, flexWrap: 'wrap' }}
                      >
                        <ListItemAvatar>
                          <Avatar sx={{ bgcolor: 'primary.main', fontWeight: 700 }}>
                            {personName[0]?.toUpperCase() || 'A'}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={
                            <Typography variant="body2" noWrap sx={{ fontWeight: 700 }}>
                              {personName}
                            </Typography>
                          }
                          secondary={
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              noWrap
                              sx={{ display: 'block' }}
                            >
                              {appt.problem || 'General consultation'} · {formatDateTime(appt.date)}
                            </Typography>
                          }
                          sx={{ minWidth: 160 }}
                        />
                        <StatusChip status={appt.status} />
                      </ListItem>
                    );
                  })}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader
              title={role === 'ADMIN' ? 'Available Doctors' : 'Recent Prescriptions'}
              action={
                <Button
                  size="small"
                  onClick={() => navigate(role === 'ADMIN' ? '/doctors' : '/prescriptions')}
                >
                  View All
                </Button>
              }
              slotProps={{ title: { variant: 'h6' } }}
            />
            <Divider />
            <CardContent sx={{ p: 0 }}>
              {role === 'ADMIN' ? (
                doctors.length === 0 ? (
                  <EmptyState title="No doctors registered" />
                ) : (
                  <List disablePadding>
                    {doctors.slice(0, 5).map((doc, idx) => (
                      <ListItem
                        key={doc.id}
                        divider={idx < Math.min(doctors.length, 5) - 1}
                        sx={{ px: 2.5, py: 1.5 }}
                      >
                        <ListItemAvatar>
                          <Avatar sx={{ bgcolor: 'secondary.main', fontWeight: 700 }}>
                            {doc.user?.username?.[0]?.toUpperCase() || 'D'}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              Dr. {doc.user?.username}
                            </Typography>
                          }
                          secondary={doc.specialization || 'General Practice'}
                        />
                      </ListItem>
                    ))}
                  </List>
                )
              ) : prescriptions.length === 0 ? (
                <EmptyState
                  title="No prescriptions yet"
                  description="Prescriptions issued during consultations appear here."
                />
              ) : (
                <List disablePadding>
                  {prescriptions.slice(0, 5).map((rx, idx) => (
                    <ListItem
                      key={rx.id}
                      divider={idx < Math.min(prescriptions.length, 5) - 1}
                      sx={{ px: 2.5, py: 1.5 }}
                    >
                      <ListItemText
                        primary={
                          <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                            {rx.medications}
                          </Typography>
                        }
                        secondary={
                          <Stack
                            direction="row"
                            spacing={1}
                            sx={{ mt: 0.25, alignItems: 'center' }}
                          >
                            <Typography variant="caption" color="text.secondary" noWrap>
                              Appt #{rx.appointment} · {rx.instructions || 'No special instructions'}
                            </Typography>
                          </Stack>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </DashboardLayout>
  );
}
