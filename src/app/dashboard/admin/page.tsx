import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/mockSession'

export default async function DashboardPage() {
  const user = await getCurrentUser()

  // Arahkan ke halaman profile sesuai role
  redirect(`/dashboard/${user.role}/profile`)
}