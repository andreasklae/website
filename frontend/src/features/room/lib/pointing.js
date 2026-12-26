import { windowRect } from './screen'
import { pageAspect } from './stage'

/** The name the glass goes by, to be found among what the pointer is over. */
export const GLASS = 'glass'

/** Whether a pointer event is on the browser window, whatever else is in front of it. */
export function onBrowser(event) {
  const hit = event.intersections.find((i) => i.object.name === GLASS)
  if (!hit) return false
  const { x, y } = hit.object.worldToLocal(hit.point.clone())
  const rect = windowRect(pageAspect())
  return Math.abs(x - rect.x) < rect.w / 2 && y > rect.y - rect.h / 2 && y < rect.y + rect.h / 2 + rect.bar
}

export const cursor = (on) => { document.body.style.cursor = on ? 'pointer' : '' }
