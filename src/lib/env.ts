// For the server. Written out in full because Next.js inlines NEXT_PUBLIC_ values only when it sees the literal name.
export const env = {
  supabaseUrl: required('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseKey: required('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  /** Where rights holders write about a cover. Until the owner picks one, readers are not offered the request. */
  rightsContact: process.env.RIGHTS_CONTACT?.trim() || null,
  siteUrl: required('SITE_URL', process.env.SITE_URL).replace(/\/$/, ''),
}

function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`)
  return value
}
