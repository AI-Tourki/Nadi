'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import { Msg } from '../ui'

const NoticeContext = createContext<(text: string) => void>(() => {})

/** Says what just happened from above the list, because the row it happened to has usually gone. */
export function Notices({ children }: { children: ReactNode }) {
  const [text, setText] = useState<string | null>(null)
  return <NoticeContext value={setText}>{text && <Msg title={text} />}{children}</NoticeContext>
}
export const useNotice = () => useContext(NoticeContext)
