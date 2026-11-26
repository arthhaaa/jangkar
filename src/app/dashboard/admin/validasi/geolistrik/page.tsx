import { redirect } from 'next/navigation';

export default function AdminGeolistrikValidationRedirect() {
  redirect('/dashboard/admin/validasi/laporan');
}
