import { baseApi } from '../../services/api';
import type { AuthTokens, User, UserRole } from '../../types';
import { setCredentials, setUser } from './authSlice';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  role: Extract<UserRole, 'PATIENT' | 'DOCTOR'>;
}

export interface StaffCreateRequest {
  username: string;
  email: string;
  password: string;
  role: UserRole;
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<{ tokens: AuthTokens; user: User }, LoginRequest>({
      async queryFn(credentials, api, _extraOptions, fetchWithBQ) {
        const loginRes = await fetchWithBQ({
          url: '/accounts/login/',
          method: 'POST',
          body: credentials,
        });
        if (loginRes.error) return { error: loginRes.error };

        const tokens = loginRes.data as AuthTokens;
        const meRes = await fetchWithBQ({
          url: '/accounts/users/me/',
          headers: { Authorization: `Bearer ${tokens.access}` },
        });
        if (meRes.error) return { error: meRes.error };

        const user = meRes.data as User;
        api.dispatch(setCredentials({ ...tokens, user }));
        return { data: { tokens, user } };
      },
    }),

    register: builder.mutation<User, RegisterRequest>({
      query: (body) => ({
        url: '/accounts/users/register/',
        method: 'POST',
        body,
      }),
    }),

    getMe: builder.query<User, void>({
      query: () => '/accounts/users/me/',
      providesTags: ['User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setUser(data));
        } catch {
          // Handled by baseQueryWithReauth
        }
      },
    }),

    updateMe: builder.mutation<User, Partial<Pick<User, 'username' | 'email'>>>({
      query: (body) => ({
        url: '/accounts/users/update_me/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['User', 'Doctor', 'Patient'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setUser(data));
        } catch {
          // Handled by component
        }
      },
    }),

    getStaff: builder.query<User[], void>({
      query: () => '/accounts/users/staff/',
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'User' as const, id })),
              { type: 'User', id: 'STAFF_LIST' },
            ]
          : [{ type: 'User', id: 'STAFF_LIST' }],
    }),

    createStaff: builder.mutation<User, StaffCreateRequest>({
      query: (body) => ({
        url: '/accounts/users/staff/',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'User', id: 'STAFF_LIST' }, 'Doctor'],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useGetMeQuery,
  useUpdateMeMutation,
  useGetStaffQuery,
  useCreateStaffMutation,
} = authApi;
