import { supabase } from './supabase'
import type { Row } from './types'

interface DbError {
  message: string
  code?: string
  details?: string
}

export function describeError(error: unknown): string {
  const fail = error as DbError | undefined
  switch (fail?.code) {
    case '23505':
      return 'That value is already in use. Choose a different one.'
    case '23503':
      return fail.message.includes('project(s)') ? fail.message : 'This record is still linked to other content, so it cannot be changed that way.'
    case '23514':
      return 'One of the values is not allowed. Check the form and try again.'
    case '23502':
      return 'A required value is missing.'
    case '42501':
      return 'You do not have permission to do that.'
    case 'PGRST116':
      return 'This record no longer exists, or you do not have permission to change it.'
    case 'PGRST301':
      return 'Your session has expired. Sign in again.'
  }
  if (fail?.message === 'Failed to fetch' || fail?.message?.includes('NetworkError')) {
    return 'Cannot reach the database. Check your connection and try again.'
  }
  return fail?.message || 'Something went wrong. Please try again.'
}

export class ApiError extends Error {
  code?: string
  constructor(error: DbError) {
    super(describeError(error))
    this.code = error.code
  }
}

export async function list<T>(table: string, order: string[] = []): Promise<T[]> {
  const rows: T[] = []
  const size = 1000
  for (let from = 0; ; from += size) {
    let query = supabase.from(table).select('*')
    for (const column of order) {
      const [name, direction] = column.split(':')
      query = query.order(name, { ascending: direction !== 'desc' })
    }
    const { data, error } = await query.range(from, from + size - 1)
    if (error) throw new ApiError(error)
    rows.push(...((data ?? []) as T[]))
    if (!data || data.length < size) return rows
  }
}

interface Result {
  data: unknown
  error: DbError | null
}

export async function insertRow<T = Row>(table: string, values: Row): Promise<T> {
  const { data, error } = (await supabase.from(table).insert(values).select().single()) as Result
  if (error) throw new ApiError(error)
  return data as T
}

export async function updateRow<T = Row>(table: string, key: string, id: string | number, values: Row): Promise<T> {
  const { data, error } = (await supabase.from(table).update(values).eq(key, id).select().single()) as Result
  if (error) throw new ApiError(error)
  return data as T
}

export async function deleteRow(table: string, key: string, id: string | number): Promise<void> {
  const { data, error } = (await supabase.from(table).delete().eq(key, id).select()) as Result
  if (error) throw new ApiError(error)
  if (!Array.isArray(data) || !data.length) throw new ApiError({ message: '', code: 'PGRST116' })
}

export async function rpc<T = unknown>(name: string, args: Row): Promise<T> {
  const { data, error } = (await supabase.rpc(name, args)) as Result
  if (error) throw new ApiError(error)
  return data as T
}
