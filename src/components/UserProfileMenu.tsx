import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Avatar,
  Box,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
import { LogOut, User as UserIcon } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { logout } from '../features/auth/authSlice';
import { baseApi } from '../services/api';
import ProfileDialog from './ProfileDialog';

export default function UserProfileMenu() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);

  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);

  const initial = user?.username?.[0]?.toUpperCase() || 'U';

  function handleLogout() {
    setAnchorEl(null);
    dispatch(logout());
    dispatch(baseApi.util.resetApiState());
    navigate('/login');
  }

  return (
    <>
      <IconButton
        aria-label="Open user profile menu"
        onClick={(e) => setAnchorEl(e.currentTarget)}
        sx={{
          p: 0.5,
          borderRadius: 99,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <Avatar
          sx={{
            width: 34,
            height: 34,
            bgcolor: 'primary.main',
            fontSize: '0.875rem',
            fontWeight: 700,
          }}
        >
          {initial}
        </Avatar>
        <Box
          sx={{
            display: { xs: 'none', sm: 'block' },
            textAlign: 'left',
            pr: 1,
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2 }}>
            {user?.username}
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', lineHeight: 1.1 }}
          >
            {user?.role}
          </Typography>
        </Box>
      </IconButton>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              minWidth: 210,
              mt: 1,
              borderRadius: 2.5,
              border: '1px solid',
              borderColor: 'divider',
            },
          },
        }}
      >
        <Box sx={{ px: 2, py: 1.25 }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            {user?.username}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
            {user?.email || user?.role}
          </Typography>
        </Box>
        <Divider />
        <MenuItem
          onClick={() => {
            setAnchorEl(null);
            setProfileOpen(true);
          }}
        >
          <ListItemIcon>
            <UserIcon size={16} />
          </ListItemIcon>
          My Profile
        </MenuItem>
        <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <LogOut size={16} />
          </ListItemIcon>
          Sign Out
        </MenuItem>
      </Menu>

      <ProfileDialog open={profileOpen} onClose={() => setProfileOpen(false)} />
    </>
  );
}
