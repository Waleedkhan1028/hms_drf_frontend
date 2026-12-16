import { baseApi } from '../../services/api';
import type { Doctor } from '../../types';

export interface UpdateDoctorRequest {
  id: number;
  specialization?: string;
  phone?: string;
}

export const doctorsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDoctors: builder.query<Doctor[], { specialization?: string } | void>({
      query: (params) => {
        const spec =
          params && params.specialization
            ? `?specialization=${encodeURIComponent(params.specialization)}`
            : '';
        return `/doctors/${spec}`;
      },
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Doctor' as const, id })),
              { type: 'Doctor', id: 'LIST' },
            ]
          : [{ type: 'Doctor', id: 'LIST' }],
    }),

    getDoctor: builder.query<Doctor, number>({
      query: (id) => `/doctors/${id}/`,
      providesTags: (_res, _err, id) => [{ type: 'Doctor', id }],
    }),

    updateDoctor: builder.mutation<Doctor, UpdateDoctorRequest>({
      query: ({ id, ...body }) => ({
        url: `/doctors/${id}/`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: 'Doctor', id },
        { type: 'Doctor', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetDoctorsQuery,
  useGetDoctorQuery,
  useUpdateDoctorMutation,
} = doctorsApi;
