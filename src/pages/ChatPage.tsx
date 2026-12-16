import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  Divider,
  IconButton,
  List,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  MenuItem,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { ArrowLeft, MessageSquarePlus, Send } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import PageHeader from '../components/PageHeader';
import FormDialog from '../components/FormDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import {
  useCreateChatRoomMutation,
  useGetChatMessagesQuery,
  useGetChatRoomsQuery,
  useSendChatMessageHttpMutation,
} from '../features/chat/chatApi';
import { useGetPatientsQuery } from '../features/patients/patientsApi';
import { showSnackbar } from '../features/ui/uiSlice';
import { buildChatWsUrl } from '../utils/apiConfig';
import { extractApiErrorMessage } from '../utils/errorHelpers';
import type { ChatMessage, ChatRoom } from '../types';

export default function ChatPage() {
  const dispatch = useAppDispatch();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const user = useAppSelector((state) => state.auth.user);
  const access = useAppSelector((state) => state.auth.access);

  const [activeRoom, setActiveRoom] = useState<ChatRoom | null>(null);
  const [liveMessages, setLiveMessages] = useState<ChatMessage[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [input, setInput] = useState('');
  const [newRoomOpen, setNewRoomOpen] = useState(false);
  const [selectedPatientUserId, setSelectedPatientUserId] = useState('');
  const [roomError, setRoomError] = useState('');

  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const { data: rooms = [], isLoading: loadingRooms } = useGetChatRoomsQuery();
  const { data: patients = [] } = useGetPatientsQuery(undefined, {
    skip: !newRoomOpen || user?.role !== 'DOCTOR',
  });
  const { data: historyMessages = [], isLoading: loadingMessages } =
    useGetChatMessagesQuery(activeRoom?.id ?? 0, {
      skip: !activeRoom,
    });

  const [createRoom, { isLoading: creatingRoom }] = useCreateChatRoomMutation();
  const [sendHttp, { isLoading: sendingHttp }] = useSendChatMessageHttpMutation();

  // Merge RTK Query history and WebSocket live messages without duplicates
  const allMessages = useMemo(() => {
    const map = new Map<number, ChatMessage>();
    historyMessages.forEach((m) => map.set(m.id, m));
    liveMessages.forEach((m) => {
      if (m.room === activeRoom?.id) map.set(m.id, m);
    });
    return Array.from(map.values()).sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  }, [historyMessages, liveMessages, activeRoom?.id]);

  // Connect WebSocket for active room
  useEffect(() => {
    if (!activeRoom || !access) return;
    setLiveMessages([]);
    setWsConnected(false);

    const ws = new WebSocket(buildChatWsUrl(activeRoom.id, access));
    wsRef.current = ws;

    ws.onopen = () => setWsConnected(true);
    ws.onclose = () => setWsConnected(false);
    ws.onerror = () => setWsConnected(false);
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as ChatMessage;
        setLiveMessages((prev) =>
          prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
        );
      } catch {
        // Ignore malformed frame
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [activeRoom, access]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [allMessages.length]);

  function roomLabel(room: ChatRoom): string {
    return user?.role === 'PATIENT'
      ? `Dr. ${room.doctor_name || 'Doctor'}`
      : room.patient_name || 'Patient';
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !activeRoom) return;
    const text = input.trim();
    setInput('');

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ message: text }));
      return;
    }

    try {
      await sendHttp({ room: activeRoom.id, text }).unwrap();
    } catch (err) {
      dispatch(
        showSnackbar({
          message: extractApiErrorMessage(err, 'Failed to send message.'),
          severity: 'error',
        })
      );
    }
  }

  async function handleCreateRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !selectedPatientUserId) return;
    setRoomError('');
    try {
      const room = await createRoom({
        doctor: user.id,
        patient: Number(selectedPatientUserId),
      }).unwrap();
      setActiveRoom(room);
      setNewRoomOpen(false);
      setSelectedPatientUserId('');
    } catch (err) {
      setRoomError(extractApiErrorMessage(err, 'Could not start conversation.'));
    }
  }

  const showRoomList = !isMobile || !activeRoom;
  const showChatWindow = !isMobile || Boolean(activeRoom);

  return (
    <DashboardLayout title="Chat">
      <PageHeader
        title="Patient-Doctor Chat"
        subtitle="Real-time messaging over WebSockets"
        actions={
          user?.role === 'DOCTOR' ? (
            <Button
              variant="contained"
              startIcon={<MessageSquarePlus size={16} />}
              onClick={() => {
                setRoomError('');
                setNewRoomOpen(true);
              }}
            >
              New Conversation
            </Button>
          ) : undefined
        }
      />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '300px 1fr' },
          gap: 2,
          height: { xs: 'calc(100vh - 210px)', md: 'calc(100vh - 190px)' },
          minHeight: 420,
        }}
      >
        {/* Conversations Panel */}
        {showRoomList && (
          <Card sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Conversations
              </Typography>
            </Box>
            <Box sx={{ flex: 1, overflowY: 'auto' }}>
              {loadingRooms ? (
                <LoadingSpinner minHeight={180} />
              ) : rooms.length === 0 ? (
                <EmptyState
                  title="No conversations yet"
                  description={
                    user?.role === 'DOCTOR'
                      ? 'Start a new conversation with a patient.'
                      : 'Conversations initiated by your doctor will appear here.'
                  }
                />
              ) : (
                <List disablePadding>
                  {rooms.map((room) => {
                    const label = roomLabel(room);
                    const selected = activeRoom?.id === room.id;
                    return (
                      <ListItemButton
                        key={room.id}
                        selected={selected}
                        divider
                        onClick={() => setActiveRoom(room)}
                      >
                        <ListItemAvatar>
                          <Avatar sx={{ bgcolor: 'secondary.main' }}>
                            {label[0]?.toUpperCase() || 'C'}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={
                            <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                              {label}
                            </Typography>
                          }
                          secondary={user?.role === 'PATIENT' ? 'Doctor' : 'Patient'}
                        />
                      </ListItemButton>
                    );
                  })}
                </List>
              )}
            </Box>
          </Card>
        )}

        {/* Messages Panel */}
        {showChatWindow && (
          <Card sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {!activeRoom ? (
              <Box
                sx={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  p: 3,
                }}
              >
                <EmptyState
                  title="Select a conversation"
                  description="Choose a chat room from the list to view messages."
                />
              </Box>
            ) : (
              <>
                <Box
                  sx={{
                    px: 2,
                    py: 1.5,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1,
                  }}
                >
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    {isMobile && (
                      <IconButton
                        aria-label="Back to conversations"
                        onClick={() => setActiveRoom(null)}
                        size="small"
                      >
                        <ArrowLeft size={18} />
                      </IconButton>
                    )}
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                      {roomLabel(activeRoom)}
                    </Typography>
                  </Stack>
                  <Chip
                    size="small"
                    label={wsConnected ? 'Live' : 'HTTP Fallback'}
                    color={wsConnected ? 'success' : 'default'}
                    variant="outlined"
                  />
                </Box>

                <Box
                  sx={{
                    flex: 1,
                    overflowY: 'auto',
                    p: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1.25,
                    bgcolor: '#f8fafc',
                  }}
                >
                  {loadingMessages ? (
                    <LoadingSpinner minHeight={160} />
                  ) : allMessages.length === 0 ? (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      align="center"
                      sx={{ mt: 4 }}
                    >
                      No messages yet. Say hello!
                    </Typography>
                  ) : (
                    allMessages.map((msg) => {
                      const isMine = msg.sender === user?.username;
                      return (
                        <Box
                          key={msg.id}
                          sx={{
                            alignSelf: isMine ? 'flex-end' : 'flex-start',
                            maxWidth: { xs: '85%', sm: '70%' },
                          }}
                        >
                          <Box
                            sx={{
                              px: 1.75,
                              py: 1,
                              borderRadius: 2.5,
                              bgcolor: isMine ? 'primary.main' : 'background.paper',
                              color: isMine ? '#ffffff' : 'text.primary',
                              border: isMine ? 'none' : '1px solid',
                              borderColor: 'divider',
                            }}
                          >
                            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                              {msg.text}
                            </Typography>
                          </Box>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{
                              display: 'block',
                              mt: 0.25,
                              textAlign: isMine ? 'right' : 'left',
                            }}
                          >
                            {msg.sender} ·{' '}
                            {new Date(msg.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </Typography>
                        </Box>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </Box>

                <Divider />
                <Box
                  component="form"
                  onSubmit={handleSend}
                  sx={{ p: 1.5, display: 'flex', gap: 1, alignItems: 'center' }}
                >
                  <TextField
                    size="small"
                    fullWidth
                    placeholder="Type a message..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={sendingHttp}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={sendingHttp || !input.trim()}
                    endIcon={<Send size={15} />}
                  >
                    Send
                  </Button>
                </Box>
              </>
            )}
          </Card>
        )}
      </Box>

      {/* New Room Dialog */}
      <FormDialog
        open={newRoomOpen}
        onClose={() => setNewRoomOpen(false)}
        title="Start Chat with Patient"
        actions={
          <>
            <Button onClick={() => setNewRoomOpen(false)} color="inherit" disabled={creatingRoom}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="new-room-form"
              variant="contained"
              disabled={creatingRoom || !selectedPatientUserId}
            >
              {creatingRoom ? 'Starting...' : 'Start Chat'}
            </Button>
          </>
        }
      >
        <Box component="form" id="new-room-form" onSubmit={handleCreateRoom}>
          <Stack spacing={2}>
            {roomError && <Alert severity="error">{roomError}</Alert>}
            <TextField
              select
              label="Select Patient"
              fullWidth
              required
              value={selectedPatientUserId}
              onChange={(e) => setSelectedPatientUserId(e.target.value)}
            >
              <MenuItem value="">— Choose a patient —</MenuItem>
              {patients.map((p) => (
                <MenuItem key={p.id} value={String(p.user?.id)}>
                  {p.user?.username}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </Box>
      </FormDialog>
    </DashboardLayout>
  );
}
