import { baseApi } from '../../services/api';
import type { Patient } from '../../types';

export interface UpdatePatientRequest {
  id: number;
  age?: number | null;
  contact?: string;
  gender?: string;
}

export const patientsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPatients: builder.query<Patient[], void>({
      query: () => '/patients/',
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Patient' as const, id })),
              { type: 'Patient', id: 'LIST' },
            ]
          : [{ type: 'Patient', id: 'LIST' }],
    }),

    getPatient: builder.query<Patient, number>({
      query: (id) => `/patients/${id}/`,
      providesTags: (_res, _err, id) => [{ type: 'Patient', id }],
    }),

    updatePatient: builder.mutation<Patient, UpdatePatientRequest>({
      query: ({ id, ...body }) => ({
        url: `/patients/${id}/`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: 'Patient', id },
        { type: 'Patient', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetPatientsQuery,
  useGetPatientQuery,
  useUpdatePatientMutation,
} = patientsApi;
