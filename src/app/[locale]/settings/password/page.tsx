import { ChangePasswordForm } from '@/components/settings/forms'
import { requireUser } from '@/server/require-user'

export default async function ChangePasswordPage() {
  await requireUser('/settings/password')
  return <ChangePasswordForm />
}
