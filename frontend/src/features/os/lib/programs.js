// Everything on the desktop, in the order it stands there.
//
// Projects are not listed here: each one in `portfolioProjects` is a program by
// itself, with an icon by its type. Give it one of its own in Icon.jsx if you like.

import { lazy } from 'react'
import { portfolioProjects } from '../../../utils/data'

export const BROWSER = 'browser'

const GAMES = [
  { id: 'rocket', title: { en: 'Asteroid Run', no: 'Asteroideferd' }, size: { w: 520, h: 640 }, run: lazy(() => import('../programs/rocket')) },
  { id: 'ducks', title: { en: 'Duck Patrol', no: 'Andevakt' }, size: { w: 808, h: 640 }, run: lazy(() => import('../programs/ducks')) },
  { id: 'drive', title: { en: 'Fjord Drive', no: 'Fjordkjøring' }, size: { w: 808, h: 640 }, run: lazy(() => import('../programs/drive')) },
]

export const PROGRAMS = [
  { id: BROWSER, title: { en: 'Browser', no: 'Nettleser' }, icon: 'browser' },
  ...portfolioProjects.map((project) => ({
    id: project.id, title: project.short ?? project.title, project, icon: project.id, type: project.type, size: { w: 640, h: 500 },
  })),
  ...GAMES.map((g) => ({ ...g, icon: g.id })),
]

export const programOf = (id) => PROGRAMS.find((p) => p.id === id)
