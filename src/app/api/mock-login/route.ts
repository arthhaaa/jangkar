import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import type { Role } from '@/types/user'

// GET /api/mock-login?role=admin  → set role yang login
// GET /api/mock-login?role=petugas
// GET /api/mock-login?role=warga
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const role = (searchParams.get('role') ?? 'warga') as Role

  // Set cookie mock_role
  const cookieStore = await cookies()
  cookieStore.set('mock_role', role, { path: '/' })

  // Redirect ke /dashboard/${role}/profile
  return NextResponse.redirect(new URL(`/dashboard/${role}/profile`, req.url))
}