import { redirect } from 'next/navigation';

export default function AdminGeolistrikSurveyRedirect() {
  redirect('/dashboard/admin/rekap-survey/lapangan?jenis=geolistrik');
}
