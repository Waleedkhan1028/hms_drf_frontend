import { AppBar, Box, IconButton, Toolbar, Typography } from '@mui/material';
import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { setMobileDrawerOpen, toggleSidebar } from '../features/ui/uiSlice';
import { SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_WIDTH } from './Sidebar';
import NotificationMenu from './NotificationMenu';
import UserProfileMenu from './UserProfileMenu';

interface NavbarProps {
  title: string;
}

export default function Navbar({ title }: NavbarProps) {
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector((state) => state.ui.sidebarCollapsed);
  const drawerWidth = collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;

  return (
    <AppBar
      position="fixed"
      color="inherit"
      sx={{
        width: { md: `calc(100% - ${drawerWidth}px)` },
        ml: { md: `${drawerWidth}px` },
        bgcolor: 'rgba(255, 255, 255, 0.92)',
        backdropFilter: 'blur(8px)',
        borderBottom: '1px solid',
        borderColor: 'divider',
        transition: 'width 0.2s ease, margin-left 0.2s ease',
      }}
    >
      <Toolbar sx={{ gap: 1.5, minHeight: 64 }}>
        {/* Mobile hamburger menu */}
        <IconButton
          aria-label="Open navigation menu"
          edge="start"
          onClick={() => dispatch(setMobileDrawerOpen(true))}
          sx={{ display: { xs: 'inline-flex', md: 'none' } }}
        >
          <Menu size={22} />
        </IconButton>

        {/* Desktop sidebar collapse toggle */}
        <IconButton
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          edge="start"
          onClick={() => dispatch(toggleSidebar())}
          sx={{ display: { xs: 'none', md: 'inline-flex' }, color: 'text.secondary' }}
        >
          {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
        </IconButton>

        <Typography
          variant="h6"
          noWrap
          sx={{ flex: 1, fontWeight: 700, fontSize: { xs: '1rem', sm: '1.1rem' } }}
        >
          {title}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <NotificationMenu />
          <UserProfileMenu />
        </Box>
      </Toolbar>
    </AppBar>
  );
}
