import { baseApi } from '../../services/api';
import type { Medicine, PharmacySale } from '../../types';

export interface MedicinePayload {
  name: string;
  manufacturer: string;
  price: number | string;
  stock: number;
  expiry_date: string;
}

export interface CreateSalePayload {
  prescription: number;
  medicine: number;
  quantity: number;
}

export const pharmacyApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMedicines: builder.query<Medicine[], void>({
      query: () => '/pharmacy/medicines/',
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Medicine' as const, id })),
              { type: 'Medicine', id: 'LIST' },
            ]
          : [{ type: 'Medicine', id: 'LIST' }],
    }),

    createMedicine: builder.mutation<Medicine, MedicinePayload>({
      query: (body) => ({
        url: '/pharmacy/medicines/',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Medicine', id: 'LIST' }],
    }),

    updateMedicine: builder.mutation<Medicine, Partial<MedicinePayload> & { id: number }>({
      query: ({ id, ...body }) => ({
        url: `/pharmacy/medicines/${id}/`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: 'Medicine', id },
        { type: 'Medicine', id: 'LIST' },
      ],
    }),

    deleteMedicine: builder.mutation<null, number>({
      query: (id) => ({
        url: `/pharmacy/medicines/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Medicine', id: 'LIST' }],
    }),

    getSales: builder.query<PharmacySale[], void>({
      query: () => '/pharmacy/sales/',
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Sale' as const, id })),
              { type: 'Sale', id: 'LIST' },
            ]
          : [{ type: 'Sale', id: 'LIST' }],
    }),

    createSale: builder.mutation<PharmacySale, CreateSalePayload>({
      query: (body) => ({
        url: '/pharmacy/sales/',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        { type: 'Sale', id: 'LIST' },
        { type: 'Medicine', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetMedicinesQuery,
  useCreateMedicineMutation,
  useUpdateMedicineMutation,
  useDeleteMedicineMutation,
  useGetSalesQuery,
  useCreateSaleMutation,
} = pharmacyApi;
