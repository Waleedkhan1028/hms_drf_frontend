export type UserRole = 'ADMIN' | 'DOCTOR' | 'PATIENT' | 'PHARMACIST' | 'LAB_TECH';

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
}

export interface Doctor {
  id: number;
  user: User;
  specialization: string;
  phone: string;
}

export interface Patient {
  id: number;
  user: User;
  age: number | null;
  contact: string;
  gender: string;
}

export type AppointmentStatus = 'PENDING' | 'APPROVED' | 'COMPLETED' | 'CANCELLED';

export interface Appointment {
  id: number;
  patient: number;
  doctor: number;
  patient_info?: Patient;
  doctor_info?: Doctor;
  date: string;
  problem: string;
  status: AppointmentStatus;
  reminder_sent: boolean;
}

export interface DoctorNote {
  id: number;
  appointment: number;
  diagnosis: string;
  notes: string;
  created_at: string;
}

export interface Prescription {
  id: number;
  appointment: number;
  medications: string;
  instructions: string;
  created_at: string;
  appointment_info?: Appointment;
}

export interface Medicine {
  id: number;
  name: string;
  manufacturer: string;
  price: string;
  stock: number;
  expiry_date: string;
  created_at: string;
}

export interface PharmacySale {
  id: number;
  prescription: number;
  medicine: number;
  quantity: number;
  total_price: string;
  sold_at: string;
  medicine_info?: Medicine;
  prescription_info?: Prescription;
}

export interface LabTest {
  id: number;
  name: string;
  description: string;
  price: string;
}

export type LabReportStatus = 'PENDING' | 'COMPLETED';

export interface LabReport {
  id: number;
  appointment: number;
  test: number;
  result: string;
  report_file: string | null;
  report_file_url: string | null;
  status: LabReportStatus;
  report_date: string;
  test_info?: LabTest;
  appointment_info?: Appointment;
}

export interface ChatRoom {
  id: number;
  created_at: string;
  doctor: number;
  patient: number;
  doctor_name: string;
  patient_name: string;
}

export interface ChatMessage {
  id: number;
  room: number;
  sender: string;
  text: string;
  created_at: string;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}
