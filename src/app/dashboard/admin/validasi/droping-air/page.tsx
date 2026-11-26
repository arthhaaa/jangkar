import { redirect } from 'next/navigation';

export default function AdminDroppingValidationRedirect() {
  redirect('/dashboard/admin/validasi/laporan');
}
