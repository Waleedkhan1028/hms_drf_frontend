import { baseApi } from '../../services/api';
import type { Appointment, AppointmentStatus } from '../../types';

export interface CreateAppointmentRequest {
  doctor: number;
  date: string;
  problem: string;
}

export interface UpdateAppointmentRequest {
  id: number;
  status?: AppointmentStatus;
  date?: string;
  problem?: string;
}

export const appointmentsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAppointments: builder.query<Appointment[], { status?: string } | void>({
      query: (params) => {
        const status = params && params.status ? `?status=${encodeURIComponent(params.status)}` : '';
        return `/appointments/${status}`;
      },
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Appointment' as const, id })),
              { type: 'Appointment', id: 'LIST' },
            ]
          : [{ type: 'Appointment', id: 'LIST' }],
    }),

    getAppointment: builder.query<Appointment, number>({
      query: (id) => `/appointments/${id}/`,
      providesTags: (_res, _err, id) => [{ type: 'Appointment', id }],
    }),

    createAppointment: builder.mutation<Appointment, CreateAppointmentRequest>({
      query: (body) => ({
        url: '/appointments/',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Appointment', id: 'LIST' }],
    }),

    updateAppointment: builder.mutation<Appointment, UpdateAppointmentRequest>({
      query: ({ id, ...body }) => ({
        url: `/appointments/${id}/`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: 'Appointment', id },
        { type: 'Appointment', id: 'LIST' },
      ],
    }),

    deleteAppointment: builder.mutation<null, number>({
      query: (id) => ({
        url: `/appointments/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Appointment', id: 'LIST' }],
    }),

    triggerReminders: builder.mutation<{ message: string; task_id: string }, void>({
      query: () => ({
        url: '/appointments/trigger-reminders/',
        method: 'POST',
      }),
    }),
  }),
});

export const {
  useGetAppointmentsQuery,
  useGetAppointmentQuery,
  useCreateAppointmentMutation,
  useUpdateAppointmentMutation,
  useDeleteAppointmentMutation,
  useTriggerRemindersMutation,
} = appointmentsApi;
