// Everything on the computer, and in what order it stands on the desktop.
//
// Projects are not listed here: each one in `portfolioProjects` is in the Projects
// folder by itself, with an icon by its type. Give it one of its own in Icon.jsx if
// you like. The computer speaks English only, unlike the website.

import { lazy } from 'react'
import { portfolioProjects } from '../../../utils/data'

export const BROWSER = 'browser'

const PROJECTS = portfolioProjects.map((project) => ({
  id: project.id, title: (project.short ?? project.title).en, icon: project.id, type: project.type, project, size: { w: 640, h: 500 },
}))

export const DESKTOP_ICONS = [
  { id: BROWSER, title: 'Browser' },
  { id: 'projects', title: 'Projects', icon: 'folder', folder: PROJECTS, size: { w: 520, h: 360 } },
  { id: 'cv', title: 'CV.doc', heading: 'CV.doc - KlæbWord', icon: 'document', size: { w: 856, h: 640 }, run: lazy(() => import('../programs/word')) },
  { id: 'campus', title: 'Campus', size: { w: 840, h: 640 }, run: lazy(() => import('../programs/campus')) },
  { id: 'varsmart', title: 'VærSmart', icon: 'in2000', size: { w: 372, h: 700 }, run: lazy(() => import('../programs/varsmart')) },
  { id: 'rocket', title: 'Asteroid Run', size: { w: 520, h: 640 }, run: lazy(() => import('../programs/rocket')) },
  { id: 'ducks', title: 'Duck Patrol', size: { w: 808, h: 640 }, run: lazy(() => import('../programs/ducks')) },
  { id: 'drive', title: 'Fjord Drive', size: { w: 808, h: 640 }, run: lazy(() => import('../programs/drive')) },
]

const ALL = [...DESKTOP_ICONS, ...PROJECTS]
export const programOf = (id) => ALL.find((p) => p.id === id)
