// The places the app knows by itself: the first favourites, and the search when it is offline. `coast` runs from 0 (deep inland) to 1 (open sea):
// together with latitude and height it is what sets one climate apart from another.
const p = (id, name, municipality, county, lat, lon, coast, alt) => ({ id, name, region: `${municipality}, ${county}`, lat, lon, coast, alt, tz: 'Europe/Oslo' })

export const PLACES = [
  { ...p('baerum', 'Bærum', 'Bærum', 'Akershus', 59.89, 10.52, 0.32, 60), near: 'oslo' },
  p('oslo', 'Oslo', 'Oslo', 'Oslo', 59.91, 10.75, 0.35, 20),
  p('bergen', 'Bergen', 'Bergen', 'Vestland', 60.39, 5.32, 0.9, 20),
  p('trondheim', 'Trondheim', 'Trondheim', 'Trøndelag', 63.43, 10.39, 0.6, 20),
  p('stavanger', 'Stavanger', 'Stavanger', 'Rogaland', 58.97, 5.73, 0.95, 15),
  p('kristiansand', 'Kristiansand', 'Kristiansand', 'Agder', 58.15, 8.0, 0.75, 10),
  p('lillehammer', 'Lillehammer', 'Lillehammer', 'Innlandet', 61.12, 10.47, 0.05, 240),
  p('roros', 'Røros', 'Røros', 'Trøndelag', 62.57, 11.38, 0, 630),
  p('alesund', 'Ålesund', 'Ålesund', 'Møre og Romsdal', 62.47, 6.15, 0.98, 10),
  p('bodo', 'Bodø', 'Bodø', 'Nordland', 67.28, 14.4, 0.85, 10),
  p('sortland', 'Sortland', 'Sortland', 'Nordland', 68.7, 15.41, 0.8, 10),
  p('narvik', 'Narvik', 'Narvik', 'Nordland', 68.44, 17.43, 0.5, 40),
  p('tromso', 'Tromsø', 'Tromsø', 'Troms', 69.65, 18.96, 0.75, 10),
  p('alta', 'Alta', 'Alta', 'Finnmark', 69.97, 23.27, 0.35, 10),
  p('karasjok', 'Karasjok', 'Karasjok', 'Finnmark', 69.47, 25.51, 0, 130),
  p('longyearbyen', 'Longyearbyen', 'Longyearbyen', 'Svalbard', 78.22, 15.65, 0.7, 10),
  // Weather, but no warnings: those are for Norway, as they were in the original.
  { ...p('berlin', 'Berlin', 'Berlin', 'Germany', 52.52, 13.4, 0.35, 35), region: 'Berlin, Germany', tz: 'Europe/Berlin', abroad: true },
  { ...p('rotterdam', 'Rotterdam', 'Rotterdam', 'Netherlands', 51.92, 4.48, 0.85, 0), region: 'South Holland, the Netherlands', tz: 'Europe/Amsterdam', abroad: true },
]

export const placeById = (id) => PLACES.find((place) => place.id === id)

/** Great-circle distance in whole kilometres. */
export function distanceKm(a, b) {
  const rad = Math.PI / 180
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2
  return Math.round(12742 * Math.asin(Math.sqrt(h)))
}

/** Whether something from storage is a place that can be shown. */
export const isPlace = (p) => Boolean(p) && [p.id, p.name, p.region, p.tz].every((v) => typeof v === 'string')
  && Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 && Number.isFinite(p.lon) && Math.abs(p.lon) <= 180

/** Lower case without Norwegian letters, so that "tromso" finds Tromsø. */
const plain = (text) => text.toLowerCase().replaceAll('ø', 'o').replaceAll('å', 'a').replaceAll('æ', 'ae')

export const searchPlaces = (query) => {
  const q = plain(query.trim())
  return PLACES.filter((place) => plain(`${place.name} ${place.region}`).includes(q))
    .sort((a, b) => plain(b.name).startsWith(q) - plain(a.name).startsWith(q))
}
