import { getTranslations } from 'next-intl/server'
import { returnTitle } from '@/server/return-to'

export async function ReturnLine({ next }: { next?: string }) {
  const title = await returnTitle(next)
  return title && <p className="lead">{(await getTranslations('auth'))('returnTo', { title })}</p>
}
