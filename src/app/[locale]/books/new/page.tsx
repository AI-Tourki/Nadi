import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { AddBookForm } from '@/components/books/add-book-form'
import { Title } from '@/components/marker'
import { one } from '@/lib/params'
import { requireUser } from '@/server/require-user'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('addBook'))('title') }
}

export default async function AddBookPage({ searchParams }: PageProps<'/[locale]/books/new'>) {
  const title = (one((await searchParams).title) ?? '').slice(0, 200)
  await requireUser(`/books/new${title ? `?title=${encodeURIComponent(title)}` : ''}`)
  const t = await getTranslations('addBook')
  return (
    <div className="wrap pad form-page">
      <div className="stack"><Title>{t('title')}</Title><p className="lead">{t('intro')}</p></div>
      <AddBookForm title={title} />
    </div>
  )
}
