// Key entries by GeoNames ID and keep the catalog coordinates for older greetings.
const approvedLandmarks = new Map();

export function approvedLandmark(lat, lon, requestedId, destinationId) {
  const matchesCoordinates = entry => entry.lat.toFixed(4) === lat.toFixed(4) && entry.lon.toFixed(4) === lon.toFixed(4);
  const matches = destinationId ? [approvedLandmarks.get(destinationId)].filter(Boolean)
    : [...approvedLandmarks.values()].filter(matchesCoordinates);
  if (matches.length !== 1 || !matchesCoordinates(matches[0])) return null;
  const {model} = matches[0];
  return !requestedId || requestedId === model.id ? model : null;
}
