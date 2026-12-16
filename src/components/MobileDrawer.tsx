import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';
import { HeartPulse, LogOut, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { logout } from '../features/auth/authSlice';
import { setMobileDrawerOpen } from '../features/ui/uiSlice';
import { baseApi } from '../services/api';
import { NAV_ITEMS } from '../routes/navItems';
import { NavIcon } from './NavIcon';
import { SIDEBAR_WIDTH } from './Sidebar';

export default function MobileDrawer() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppSelector((state) => state.auth.user);
  const open = useAppSelector((state) => state.ui.mobileDrawerOpen);

  const visibleItems = useMemo(
    () => NAV_ITEMS.filter((item) => user && item.roles.includes(user.role)),
    [user]
  );

  function closeDrawer() {
    dispatch(setMobileDrawerOpen(false));
  }

  function handleNavigate(path: string) {
    navigate(path);
    closeDrawer();
  }

  function handleLogout() {
    closeDrawer();
    dispatch(logout());
    dispatch(baseApi.util.resetApiState());
    navigate('/login');
  }

  return (
    <Drawer
      variant="temporary"
      open={open}
      onClose={closeDrawer}
      ModalProps={{ keepMounted: true }}
      sx={{
        display: { xs: 'block', md: 'none' },
        '& .MuiDrawer-paper': {
          width: SIDEBAR_WIDTH,
          boxSizing: 'border-box',
          bgcolor: '#0f2942',
          color: '#e2e8f0',
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 2,
          minHeight: 64,
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: 2,
              bgcolor: '#0284c7',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <HeartPulse size={18} />
          </Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#fff' }}>
            HMS Pro
          </Typography>
        </Box>
        <IconButton
          aria-label="Close navigation menu"
          onClick={closeDrawer}
          sx={{ color: '#cbd5e1' }}
        >
          <X size={20} />
        </IconButton>
      </Box>

      <List sx={{ px: 1.25, py: 1.5, flex: 1 }}>
        {visibleItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <ListItemButton
              key={item.path}
              selected={active}
              onClick={() => handleNavigate(item.path)}
              sx={{
                borderRadius: 2,
                mb: 0.5,
                minHeight: 44,
                color: active ? '#ffffff' : '#cbd5e1',
                bgcolor: active ? '#0284c7' : 'transparent',
                '&.Mui-selected': {
                  bgcolor: '#0284c7',
                  color: '#ffffff',
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
                <NavIcon name={item.iconName} />
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                slotProps={{ primary: { sx: { fontSize: '0.9rem', fontWeight: active ? 600 : 500 } } }}
              />
            </ListItemButton>
          );
        })}
      </List>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />
      <Box sx={{ p: 1.25 }}>
        <ListItemButton
          onClick={handleLogout}
          sx={{
            borderRadius: 2,
            minHeight: 44,
            color: '#fca5a5',
            '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.16)' },
          }}
        >
          <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
            <LogOut size={19} />
          </ListItemIcon>
          <ListItemText primary="Sign Out" />
        </ListItemButton>
      </Box>
    </Drawer>
  );
}
