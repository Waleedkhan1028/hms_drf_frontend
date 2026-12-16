import type { UserRole } from '../types';

export interface NavItem {
  label: string;
  path: string;
  iconName:
    | 'dashboard'
    | 'appointments'
    | 'patients'
    | 'doctors'
    | 'prescriptions'
    | 'pharmacy'
    | 'lab'
    | 'chat';
  roles: UserRole[];
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    path: '/dashboard',
    iconName: 'dashboard',
    roles: ['ADMIN', 'DOCTOR', 'PATIENT'],
  },
  {
    label: 'Appointments',
    path: '/appointments',
    iconName: 'appointments',
    roles: ['ADMIN', 'DOCTOR', 'PATIENT'],
  },
  {
    label: 'Patients',
    path: '/patients',
    iconName: 'patients',
    roles: ['ADMIN', 'DOCTOR'],
  },
  {
    label: 'Doctors',
    path: '/doctors',
    iconName: 'doctors',
    roles: ['ADMIN', 'DOCTOR', 'PATIENT'],
  },
  {
    label: 'Prescriptions',
    path: '/prescriptions',
    iconName: 'prescriptions',
    roles: ['ADMIN', 'DOCTOR', 'PATIENT'],
  },
  {
    label: 'Pharmacy',
    path: '/pharmacy',
    iconName: 'pharmacy',
    roles: ['ADMIN', 'DOCTOR', 'PATIENT'],
  },
  {
    label: 'Lab Reports',
    path: '/lab',
    iconName: 'lab',
    roles: ['ADMIN', 'DOCTOR', 'PATIENT'],
  },
  {
    label: 'Chat',
    path: '/chat',
    iconName: 'chat',
    roles: ['DOCTOR', 'PATIENT'],
  },
];
