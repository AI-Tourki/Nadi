import { notFound } from 'next/navigation'

/** Unknown addresses inside a language get our own page, in that language. */
export default function UnknownPage() {
  notFound()
}
