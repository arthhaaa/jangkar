import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/mockSession'
import { dummyUsers } from '@/data/dummyUsers'

// GET /api/profile → ambil data user yang sedang login
export async function GET() {
  const user = await getCurrentUser()
  return NextResponse.json(user)
}

// PUT /api/profile → update data user yang sedang login
export async function PUT(req: Request) {
  const body = await req.json()
  const user = await getCurrentUser()

  // Gabungkan data lama dengan data baru
  const updated = { ...user, ...body }

  // Simpan ke data dummy (di memori)
  dummyUsers[user.role] = updated

  // Simulasi delay jaringan 0.5 detik
  await new Promise((r) => setTimeout(r, 500))

  return NextResponse.json({ success: true, data: updated })
}