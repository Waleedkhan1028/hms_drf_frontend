import { baseApi } from '../../services/api';
import type { ChatMessage, ChatRoom } from '../../types';

export const chatApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getChatRooms: builder.query<ChatRoom[], void>({
      query: () => '/chat/rooms/',
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'ChatRoom' as const, id })),
              { type: 'ChatRoom', id: 'LIST' },
            ]
          : [{ type: 'ChatRoom', id: 'LIST' }],
    }),

    createChatRoom: builder.mutation<ChatRoom, { doctor: number; patient: number }>({
      query: (body) => ({
        url: '/chat/rooms/',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'ChatRoom', id: 'LIST' }],
    }),

    getChatMessages: builder.query<ChatMessage[], number>({
      query: (roomId) => `/chat/messages/?room=${roomId}`,
      providesTags: (_res, _err, roomId) => [{ type: 'ChatMessage', id: roomId }],
    }),

    sendChatMessageHttp: builder.mutation<ChatMessage, { room: number; text: string }>({
      query: (body) => ({
        url: '/chat/messages/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, _err, { room }) => [{ type: 'ChatMessage', id: room }],
    }),
  }),
});

export const {
  useGetChatRoomsQuery,
  useCreateChatRoomMutation,
  useGetChatMessagesQuery,
  useSendChatMessageHttpMutation,
} = chatApi;
