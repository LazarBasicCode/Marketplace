// Bendera global: ada sesuatu yang bergerak di belakang kaca (mis. visualizer beat), jadi semua
// GlassLayer (tombol, input, pencarian, tab, ...) harus menggambar ulang backdrop tiap frame
// seperti `live`. Dinyalakan hanya selama visualizer benar-benar bergerak, karena mode live lebih berat.
import { useSyncExternalStore } from 'react'

let on = false
const subs = new Set<() => void>()

export const setLiveBackdrop = (v: boolean) => {
  if (v === on) return
  on = v
  subs.forEach((f) => f())
}

export const useLiveBackdrop = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => on,
    () => false,
  )
