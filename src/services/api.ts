import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { API_BASE_URL } from '../utils/apiConfig';
import { logout, setAccessToken } from '../features/auth/authSlice';

interface StateWithAuth {
  auth: {
    access: string | null;
    refresh: string | null;
  };
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as StateWithAuth).auth.access;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

let refreshInFlight: Promise<string | null> | null = null;

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  const requestUrl = typeof args === 'string' ? args : args.url;
  const isAuthEndpoint =
    requestUrl.includes('/accounts/login/') ||
    requestUrl.includes('/accounts/token/refresh/') ||
    requestUrl.includes('/accounts/users/register/');

  if (result.error?.status === 401 && !isAuthEndpoint) {
    const refreshToken = (api.getState() as StateWithAuth).auth.refresh;
    if (!refreshToken) {
      api.dispatch(logout());
      return result;
    }

    if (!refreshInFlight) {
      refreshInFlight = (async () => {
        const refreshResult = await rawBaseQuery(
          {
            url: '/accounts/token/refresh/',
            method: 'POST',
            body: { refresh: refreshToken },
          },
          api,
          extraOptions
        );
        const data = refreshResult.data as { access?: string } | undefined;
        if (data?.access) {
          api.dispatch(setAccessToken(data.access));
          return data.access;
        }
        api.dispatch(logout());
        return null;
      })().finally(() => {
        refreshInFlight = null;
      });
    }

    const newAccess = await refreshInFlight;
    if (newAccess) {
      result = await rawBaseQuery(args, api, extraOptions);
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'User',
    'Doctor',
    'Patient',
    'Appointment',
    'Note',
    'Prescription',
    'Medicine',
    'Sale',
    'LabTest',
    'LabReport',
    'ChatRoom',
    'ChatMessage',
  ],
  endpoints: () => ({}),
});
