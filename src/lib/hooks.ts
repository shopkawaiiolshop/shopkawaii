import { useCallback, useEffect, useState } from 'react'
import { db, type ListOpts } from './db'

/** Ambil daftar data dan otomatis refresh saat ada perubahan (realtime). */
export function useList<T>(table: string, opts: ListOpts = {}, extraTables: string[] = []) {
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const optsKey = JSON.stringify(opts)
  const reload = useCallback(async () => {
    try {
      setData(await db.list<T>(table, JSON.parse(optsKey)))
      setError(null)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [table, optsKey])
  useEffect(() => {
    reload()
    return db.subscribe([table, ...extraTables], reload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload, extraTables.join(',')])
  return { data, loading, error, reload, setData }
}
