import { create } from 'zustand'
import { DESKTOP, TASKBAR } from './screen.js'

const FLOOR = DESKTOP.h - TASKBAR
/** How much of a title bar must stay within reach. */
const REACH = 60

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const top = (windows) => windows.reduce((z, w) => Math.max(z, w.z), 0)
const change = (windows, id, to) => windows.map((w) => (w.id === id ? { ...w, ...to } : w))

/** The window being worked in: the uppermost one that is not put away. */
export const activeOf = (windows) => windows
  .filter((w) => !w.minimized)
  .reduce((a, w) => (!a || w.z > a.z ? w : a), null)?.id ?? null

/** Open windows, in the order they were opened, which is their order in the bar. */
export const useWindows = create((set, get) => ({
  windows: [],

  /** Opens a program, or brings it forward if it is open already. */
  open: (id, { w = 560, h = 420 } = {}) => {
    const { windows, focus } = get()
    if (windows.some((x) => x.id === id)) { focus(id); return }
    const [width, height] = [Math.min(w, DESKTOP.w), Math.min(h, FLOOR)]
    // Each a little down and to the right of the last, from the middle.
    const step = (windows.length % 6) * 24
    set({
      windows: [...windows, {
        id,
        w: width,
        h: height,
        x: clamp((DESKTOP.w - width) / 2 + 40 + step, 0, DESKTOP.w - width),
        y: clamp((FLOOR - height) / 2 - 40 + step, 0, FLOOR - height),
        z: top(windows) + 1,
        minimized: false,
        maximized: false,
      }],
    })
  },
  close: (id) => set({ windows: get().windows.filter((w) => w.id !== id) }),
  focus: (id) => set({ windows: change(get().windows, id, { minimized: false, z: top(get().windows) + 1 }) }),
  minimize: (id) => set({ windows: change(get().windows, id, { minimized: true }) }),
  /** What its button in the bar does: puts away the one you are in, brings forward any other. */
  toggle: (id) => (activeOf(get().windows) === id ? get().minimize(id) : get().focus(id)),
  maximize: (id) => {
    const w = get().windows.find((x) => x.id === id)
    set({ windows: change(get().windows, id, { maximized: !w.maximized }) })
  },
  move: (id, x, y) => {
    const w = get().windows.find((a) => a.id === id)
    if (!w || w.maximized) return
    set({ windows: change(get().windows, id, { x: clamp(x, REACH - w.w, DESKTOP.w - REACH), y: clamp(y, 0, FLOOR - 24) }) })
  },
}))
