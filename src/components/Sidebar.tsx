import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Tooltip,
  Typography,
} from '@mui/material';
import { HeartPulse, LogOut } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { logout } from '../features/auth/authSlice';
import { baseApi } from '../services/api';
import { NAV_ITEMS } from '../routes/navItems';
import { NavIcon } from './NavIcon';

export const SIDEBAR_WIDTH = 248;
export const SIDEBAR_COLLAPSED_WIDTH = 76;

export default function Sidebar() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppSelector((state) => state.auth.user);
  const collapsed = useAppSelector((state) => state.ui.sidebarCollapsed);

  const width = collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;

  const visibleItems = useMemo(
    () => NAV_ITEMS.filter((item) => user && item.roles.includes(user.role)),
    [user]
  );

  function handleLogout() {
    dispatch(logout());
    dispatch(baseApi.util.resetApiState());
    navigate('/login');
  }

  return (
    <Drawer
      variant="permanent"
      sx={{
        display: { xs: 'none', md: 'block' },
        width,
        flexShrink: 0,
        transition: 'width 0.2s ease',
        '& .MuiDrawer-paper': {
          width,
          boxSizing: 'border-box',
          bgcolor: '#0f2942',
          color: '#e2e8f0',
          borderRight: '1px solid rgba(255,255,255,0.08)',
          overflowX: 'hidden',
          transition: 'width 0.2s ease',
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      {/* Brand */}
      <Box
        onClick={() => navigate('/dashboard')}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          gap: 1.5,
          px: collapsed ? 1 : 2.5,
          minHeight: 64,
          cursor: 'pointer',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 2,
            bgcolor: '#0284c7',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <HeartPulse size={20} />
        </Box>
        {!collapsed && (
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle1" noWrap sx={{ fontWeight: 700, color: '#fff' }}>
              HMS Pro
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(226,232,240,0.65)', display: 'block', lineHeight: 1.1 }}>
              Healthcare Suite
            </Typography>
          </Box>
        )}
      </Box>

      {/* Nav links */}
      <List sx={{ px: 1.25, py: 1.5, flex: 1 }}>
        {visibleItems.map((item) => {
          const active = location.pathname === item.path;
          const button = (
            <ListItemButton
              key={item.path}
              selected={active}
              onClick={() => navigate(item.path)}
              sx={{
                borderRadius: 2,
                mb: 0.5,
                minHeight: 42,
                justifyContent: collapsed ? 'center' : 'flex-start',
                px: collapsed ? 1.25 : 1.75,
                color: active ? '#ffffff' : '#cbd5e1',
                bgcolor: active ? '#0284c7' : 'transparent',
                '&:hover': {
                  bgcolor: active ? '#0369a1' : 'rgba(255,255,255,0.08)',
                  color: '#ffffff',
                },
                '&.Mui-selected': {
                  bgcolor: '#0284c7',
                  color: '#ffffff',
                  '&:hover': { bgcolor: '#0369a1' },
                },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: collapsed ? 0 : 34,
                  color: 'inherit',
                  justifyContent: 'center',
                }}
              >
                <NavIcon name={item.iconName} />
              </ListItemIcon>
              {!collapsed && (
                <ListItemText
                  primary={item.label}
                  slotProps={{
                    primary: {
                      noWrap: true,
                      sx: { fontSize: '0.885rem', fontWeight: active ? 600 : 500 },
                    },
                  }}
                />
              )}
            </ListItemButton>
          );

          return collapsed ? (
            <Tooltip key={item.path} title={item.label} placement="right">
              {button}
            </Tooltip>
          ) : (
            button
          );
        })}
      </List>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />

      {/* Logout */}
      <Box sx={{ p: 1.25 }}>
        <Tooltip title={collapsed ? 'Sign Out' : ''} placement="right">
          <ListItemButton
            onClick={handleLogout}
            sx={{
              borderRadius: 2,
              minHeight: 42,
              justifyContent: collapsed ? 'center' : 'flex-start',
              px: collapsed ? 1.25 : 1.75,
              color: '#fca5a5',
              '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.16)' },
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: collapsed ? 0 : 34,
                color: 'inherit',
                justifyContent: 'center',
              }}
            >
              <LogOut size={19} />
            </ListItemIcon>
            {!collapsed && (
              <ListItemText
                primary="Sign Out"
                slotProps={{ primary: { sx: { fontSize: '0.885rem', fontWeight: 500 } } }}
              />
            )}
          </ListItemButton>
        </Tooltip>
      </Box>
    </Drawer>
  );
}
