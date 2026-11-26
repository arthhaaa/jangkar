import apiClient from '@/services/api-client'
import { ENDPOINTS } from '@/services/endpoint'

const MANAGED_ROLES = new Set(['adm', 'ptg', 'admin', 'petugas', 'petugas_lapangan'])

export function isManagedUserRole(user: Record<string, unknown>) {
  const role = user.id_role ?? user.role
  return typeof role === 'string' && MANAGED_ROLES.has(role.toLowerCase())
}

export async function isSuperadminToken(token: string) {
  const role = await getTokenRole(token)
  return role === 'sadm' || role === 'spr' || role === 'superadmin'
}

export async function isAdminToken(token: string) {
  const role = await getTokenRole(token)
  return role === 'adm' || role === 'admin'
}

async function getTokenRole(token: string) {
  const response = await apiClient.get(ENDPOINTS.ME, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const user = response.data?.data?.user ?? response.data?.data ?? response.data
  return String(user?.id_role ?? user?.role ?? '').toLowerCase()
}
