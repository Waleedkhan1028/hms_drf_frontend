import { baseApi } from '../../services/api';
import type { DoctorNote, Prescription } from '../../types';

export interface NotePayload {
  appointmentId: number;
  diagnosis: string;
  notes: string;
}

export interface PrescriptionPayload {
  appointmentId: number;
  medications: string;
  instructions: string;
}

export const prescriptionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDoctorNote: builder.query<DoctorNote, number>({
      query: (appointmentId) => `/medical/notes/${appointmentId}/`,
      providesTags: (_res, _err, id) => [{ type: 'Note', id }],
    }),

    createDoctorNote: builder.mutation<DoctorNote, NotePayload>({
      query: ({ appointmentId, ...body }) => ({
        url: `/medical/notes/${appointmentId}/`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, _err, { appointmentId }) => [
        { type: 'Note', id: appointmentId },
      ],
    }),

    updateDoctorNote: builder.mutation<DoctorNote, NotePayload>({
      query: ({ appointmentId, ...body }) => ({
        url: `/medical/notes/${appointmentId}/`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, _err, { appointmentId }) => [
        { type: 'Note', id: appointmentId },
      ],
    }),

    getPrescriptions: builder.query<Prescription[], void>({
      query: () => '/medical/prescriptions/',
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ appointment }) => ({
                type: 'Prescription' as const,
                id: appointment,
              })),
              { type: 'Prescription', id: 'LIST' },
            ]
          : [{ type: 'Prescription', id: 'LIST' }],
    }),

    getPrescriptionByAppointment: builder.query<Prescription, number>({
      query: (appointmentId) => `/medical/prescriptions/${appointmentId}/`,
      providesTags: (_res, _err, id) => [{ type: 'Prescription', id }],
    }),

    createPrescription: builder.mutation<Prescription, PrescriptionPayload>({
      query: ({ appointmentId, ...body }) => ({
        url: `/medical/prescriptions/${appointmentId}/`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, _err, { appointmentId }) => [
        { type: 'Prescription', id: appointmentId },
        { type: 'Prescription', id: 'LIST' },
      ],
    }),

    updatePrescription: builder.mutation<Prescription, PrescriptionPayload>({
      query: ({ appointmentId, ...body }) => ({
        url: `/medical/prescriptions/${appointmentId}/`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, _err, { appointmentId }) => [
        { type: 'Prescription', id: appointmentId },
        { type: 'Prescription', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetDoctorNoteQuery,
  useCreateDoctorNoteMutation,
  useUpdateDoctorNoteMutation,
  useGetPrescriptionsQuery,
  useGetPrescriptionByAppointmentQuery,
  useCreatePrescriptionMutation,
  useUpdatePrescriptionMutation,
} = prescriptionsApi;
