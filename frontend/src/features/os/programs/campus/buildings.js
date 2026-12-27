// The buildings on the campus and the courses in each, by course code.
//
// A new course in courses.json finds a home by its tags. To choose it yourself, add its code here.
// `area` is where the building stands in the picture (x, y, width, height), of 416 x 304.
// `short` is what a course is called on the things in the room, where there is little space.

export const PICTURE = { w: 416, h: 304 }
export const NEW = 'new'

export const BUILDINGS = [
  {
    id: 'tower', name: 'Algorithm Tower', about: 'Algorithms, data and AI', area: [18, 0, 84, 119],
    codes: ['IN2010', 'IN2090', 'IN4050'], tags: ['Algorithms/data', 'Databases', 'Machine Learning', 'AI', 'Math', 'Statistics'],
  },
  {
    id: 'hall', name: 'The Old Hall', about: 'Philosophy', area: [133, 10, 131, 104],
    codes: ['EXPHIL03'], tags: ['Philosophy', 'Epistemology', 'Ontology', 'Metaphysics'],
  },
  {
    id: 'media', name: 'Media House', about: 'Media, film and journalism', area: [300, 4, 98, 107],
    codes: ['MEVIT2610', 'MEVIT1320', 'MEVIT2532', 'MEVIT3540'], tags: ['Media communication', 'Journalism', 'Film', 'Politics'],
  },
  {
    id: 'programming', name: 'Programming Hall', about: 'Programming and software engineering', area: [12, 119, 100, 92],
    codes: ['IN1000', 'IN1010', 'IN2000', 'IN5320'], tags: ['Programming', 'OOP', 'Software engineering', 'Full stack', 'JavaScript', 'React'],
  },
  {
    id: 'machine', name: 'Machine Room', about: 'Systems and performance', area: [278, 126, 115, 77],
    codes: ['IN1020', 'IN2140', 'IN5700', 'IN5060'], tags: ['OS', 'TCP/IP', 'UDP', 'Docker', 'Assembly', 'C'],
  },
  {
    id: 'studio', name: 'Design Studio', about: 'Design, use and organisations', area: [112, 205, 112, 95],
    codes: ['IN1050', 'IN1060', 'IN2020', 'IN1030', 'IN2150'], tags: ['Design', 'HCI', 'UX', 'UCD', 'UD', 'UI', 'IT infrastructure'],
  },
  {
    id: NEW, name: 'New building', about: 'Still going up', area: [4, 212, 92, 88],
    codes: [], tags: [],
  },
  {
    id: 'berlin', name: 'Freie Universität Berlin', about: 'An exchange semester', area: [241, 82, 171, 127],
    codes: ['19303501/02', '19334212'], tags: [], away: true,
  },
]

/** The way to Berlin, and back. */
export const STATION = { id: 'station', name: 'Campus Station', area: [271, 204, 145, 100] }
export const HOMEWARD = { id: 'homeward', name: 'Train home', area: [2, 238, 238, 64] }

export const SHORT = {
  IN1000: 'Intro to programming',
  IN1010: 'Object-oriented programming',
  IN2000: 'Software engineering project',
  IN5320: 'Platform ecosystems',
  IN1050: 'Intro to design, use, interaction',
  IN1060: 'Use-oriented design',
  IN2020: 'Interaction design methods',
  IN1030: 'Systems and requirements',
  IN2150: 'IT in organisations',
  IN2010: 'Algorithms and data structures',
  IN2090: 'Databases and data modeling',
  IN4050: 'AI and machine learning',
  IN1020: 'Computer technology',
  IN2140: 'Operating systems and networks',
  IN5700: 'Fog and cloud computing',
  IN5060: 'Performance analysis',
  MEVIT2610: 'Political communication',
  MEVIT1320: 'Journalism and ethics',
  MEVIT2532: 'History of Film',
  MEVIT3540: 'Imaging media',
  EXPHIL03: 'Examen Philosophicum',
  '19303501/02': 'Advanced Algorithms',
  19334212: 'Machine learning with graphs',
}

export const shortName = (course) => SHORT[course.code] ?? course.name.en

/** The building this course is listed in, or the one it has most tags in common with. */
function homeOf(course) {
  const listed = BUILDINGS.find((b) => b.codes.includes(course.code))
  if (listed) return listed.id
  const tags = course.tags?.en ?? []
  const fit = (b) => b.tags.filter((t) => tags.includes(t)).length
  const best = BUILDINGS.reduce((a, b) => (fit(b) > fit(a) ? b : a))
  return fit(best) ? best.id : NEW
}

/** Every course under the id of its building, in the order the building lists them. */
export function moveIn(courses) {
  const homes = Object.fromEntries(BUILDINGS.map((b) => [b.id, []]))
  courses.forEach((c) => homes[homeOf(c)].push(c))
  BUILDINGS.forEach(({ id, codes }) => {
    const place = (c) => (codes.includes(c.code) ? codes.indexOf(c.code) : codes.length)
    homes[id].sort((a, b) => place(a) - place(b))
  })
  return homes
}
