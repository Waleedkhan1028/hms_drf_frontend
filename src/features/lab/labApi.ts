import { baseApi } from '../../services/api';
import type { LabReport, LabReportStatus, LabTest } from '../../types';

export interface LabTestPayload {
  name: string;
  description: string;
  price: number | string;
}

export interface CreateLabReportPayload {
  appointment: number;
  test: number;
  result: string;
  status: LabReportStatus;
}

export const labApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getLabTests: builder.query<LabTest[], void>({
      query: () => '/lab/tests/',
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'LabTest' as const, id })),
              { type: 'LabTest', id: 'LIST' },
            ]
          : [{ type: 'LabTest', id: 'LIST' }],
    }),

    createLabTest: builder.mutation<LabTest, LabTestPayload>({
      query: (body) => ({
        url: '/lab/tests/',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'LabTest', id: 'LIST' }],
    }),

    updateLabTest: builder.mutation<LabTest, Partial<LabTestPayload> & { id: number }>({
      query: ({ id, ...body }) => ({
        url: `/lab/tests/${id}/`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: [{ type: 'LabTest', id: 'LIST' }],
    }),

    deleteLabTest: builder.mutation<null, number>({
      query: (id) => ({
        url: `/lab/tests/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'LabTest', id: 'LIST' }],
    }),

    getLabReports: builder.query<LabReport[], { appointmentId?: number } | void>({
      query: (params) => {
        const qs =
          params && params.appointmentId
            ? `?appointment=${params.appointmentId}`
            : '';
        return `/lab/reports/${qs}`;
      },
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'LabReport' as const, id })),
              { type: 'LabReport', id: 'LIST' },
            ]
          : [{ type: 'LabReport', id: 'LIST' }],
    }),

    createLabReport: builder.mutation<LabReport, CreateLabReportPayload>({
      query: (body) => ({
        url: '/lab/reports/',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'LabReport', id: 'LIST' }],
    }),

    updateLabReport: builder.mutation<LabReport, { id: number; formData: FormData }>({
      query: ({ id, formData }) => ({
        url: `/lab/reports/${id}/`,
        method: 'PATCH',
        body: formData,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: 'LabReport', id },
        { type: 'LabReport', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetLabTestsQuery,
  useCreateLabTestMutation,
  useUpdateLabTestMutation,
  useDeleteLabTestMutation,
  useGetLabReportsQuery,
  useCreateLabReportMutation,
  useUpdateLabReportMutation,
} = labApi;
