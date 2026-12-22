/**
 * Pure train logic shared by the map page: merging the trains that two Renfe feeds publish
 * twice and telling which trains have not moved for a while. It touches neither the DOM nor
 * Leaflet, so it runs the same in the browser and in the tests.
 */
import { SOURCES, UPDATE } from './config.js';

// Mean Earth radius in metres, the same one Leaflet uses for its distances.
const EARTH_RADIUS = 6371000;
const radians = (degrees) => degrees * Math.PI / 180;

/** Great-circle distance in metres between two { latitude, longitude } points. */
export function distanceBetween(a, b) {
  const latitudeChange = radians(b.latitude - a.latitude);
  const longitudeChange = radians(b.longitude - a.longitude);
  const h = Math.sin(latitudeChange / 2) ** 2 +
    Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(longitudeChange / 2) ** 2;
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Finds long-distance trains that Cercanías also publishes. A long-distance train with the
 * same number as a Cercanías train less than `crossFeedMergeDistance` away is the same train
 * published twice: the Cercanías entry (line and own timestamp) is kept and gains the
 * long-distance trip. Copies are returned, so the snapshots stay untouched.
 * @param {object[]} commuter Cercanías trains.
 * @param {object[]} longDistance Long-distance trains.
 * @param {string} alsoPublishedIn Translated name of the long-distance source, for the details.
 * @returns {{ merged: Map<string, object>, hidden: Set<string> }} Merged copies by Cercanías
 *   key, and the keys of the long-distance trains they replace.
 */
export function mergeCrossFeed(commuter, longDistance, alsoPublishedIn) {
  const merged = new Map();
  const hidden = new Set();
  if (!commuter.length || !longDistance.length) return { merged, hidden };
  const byNumber = new Map(commuter.filter((train) => train.trainId).map((train) => [train.trainId, train]));
  for (const train of longDistance) {
    const twin = byNumber.get(train.trainId);
    if (!twin || merged.has(twin.key)) continue;
    if (distanceBetween(twin, train) > UPDATE.crossFeedMergeDistance) continue;
    hidden.add(train.key);
    merged.set(twin.key, {
      ...twin,
      // Both feeds publish delays for these trains; Cercanías is preferred, like its position.
      delay: twin.delay ?? train.delay,
      canceled: twin.canceled || train.canceled,
      search: twin.search + ' ' + train.search,
      listLabel: [twin.listLabel, ...train.tripIds].join(' · '),
      details: [...twin.details,
        ['Viaje en larga y media distancia', train.tripIds.join(', ') || null],
        ['También publicado en', alsoPublishedIn]],
    });
  }
  return { merged, hidden };
}

/**
 * Records when each train's published position last changed. `moved` is false until a
 * change has been seen, so `since` is then only a lower bound. Trains of the source that
 * are no longer published are forgotten.
 * @param {Map<string, object>} sightings Sightings by train key, updated in place.
 * @param {string} sourceId Source of `trains`.
 * @param {object[]} trains The source's latest trains.
 * @param {number} time Receipt time in milliseconds.
 */
export function recordSightings(sightings, sourceId, trains, time) {
  const current = new Set();
  for (const train of trains) {
    current.add(train.key);
    const seen = sightings.get(train.key);
    if (!seen || seen.latitude !== train.latitude || seen.longitude !== train.longitude) {
      sightings.set(train.key, { latitude: train.latitude, longitude: train.longitude, since: time, moved: !!seen });
    }
  }
  for (const key of sightings.keys()) {
    if (key.startsWith(sourceId + ':') && !current.has(key)) sightings.delete(key);
  }
}

/**
 * Adds `still` ({ for, exact, flagged }) to a train whose position has not changed for
 * `stillAfter`. Nothing is claimed while the whole source looks stale: its panel already
 * warns about that, and every train would otherwise be flagged. Trains stopped at a
 * station are described but not flagged, since long stops are normal there.
 * @param {object} train Train to check.
 * @param {object | undefined} seen Its sighting, from recordSightings().
 * @param {number | undefined} sourceChangedAt When its source last published a change.
 * @param {number} now Current time in milliseconds.
 * @returns {object} The same train, or a copy with `still`.
 */
export function withStillness(train, seen, sourceChangedAt, now) {
  if (!seen || sourceChangedAt === undefined || now - sourceChangedAt > SOURCES[train.source].staleAfter) {
    return train;
  }
  const elapsed = now - seen.since;
  if (elapsed < UPDATE.stillAfter) return train;
  return { ...train, still: { for: elapsed, exact: seen.moved, flagged: train.status !== 'STOPPED_AT' } };
}
