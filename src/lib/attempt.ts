import { unstable_rethrow } from 'next/navigation'

/** Data, or null when loading failed, so a page can show its own error in place and keep the rest. */
export async function attempt<T>(load: Promise<T>): Promise<{ data: T } | null> {
  try {
    return { data: await load }
  } catch (error) {
    unstable_rethrow(error)
    console.error(error)
    return null
  }
}
