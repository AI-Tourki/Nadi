'use server'

import type { z } from 'zod'
import type { Result } from '@/lib/result'
import {
  addToShelfSchema, editThoughtSchema, id, newThoughtSchema, reflectionSchema, setPlaceSchema, setStatusSchema,
} from '@/lib/schemas'
import * as journal from '@/server/journal'
import * as shelf from '@/server/shelf'
import { runAsUser } from './run'

type Entry = Awaited<ReturnType<typeof journal.saveThought>>
type ShelfEntry = Awaited<ReturnType<typeof shelf.addToShelf>>

export async function addToShelf(input: z.input<typeof addToShelfSchema>): Promise<Result<ShelfEntry>> {
  return runAsUser(addToShelfSchema, input, shelf.addToShelf)
}

export async function setShelfStatus(input: z.input<typeof setStatusSchema>): Promise<Result<ShelfEntry>> {
  return runAsUser(setStatusSchema, input, shelf.setStatus)
}

export async function setBookPlace(input: z.input<typeof setPlaceSchema>): Promise<Result<ShelfEntry>> {
  return runAsUser(setPlaceSchema, input, shelf.setPlace)
}

/** Also deletes the book's thoughts and reflection. Confirm that with the reader first. */
export async function removeFromShelf(shelfEntryId: string): Promise<Result<void>> {
  return runAsUser(id, shelfEntryId, shelf.removeFromShelf)
}

/** Also returns the reader's place afterwards, because writing further on moves it. */
export async function saveThought(input: z.input<typeof newThoughtSchema>): Promise<Result<Awaited<ReturnType<typeof shelf.getPlace>>>> {
  return runAsUser(newThoughtSchema, input, async (db, thought) => {
    await journal.saveThought(db, thought)
    return shelf.getPlace(db, thought.shelfEntryId)
  })
}

export async function editThought(input: z.input<typeof editThoughtSchema>): Promise<Result<Entry>> {
  return runAsUser(editThoughtSchema, input, journal.updateThought)
}

export async function deleteEntry(entryId: string): Promise<Result<void>> {
  return runAsUser(id, entryId, journal.deleteEntry)
}

export async function saveReflection(input: z.input<typeof reflectionSchema>): Promise<Result<Entry>> {
  return runAsUser(reflectionSchema, input, journal.saveReflection)
}
