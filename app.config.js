// Extends app.json with values that come from the build environment (never committed):
//   GOOGLE_MAPS_API_KEY  Android map tiles (Google Maps SDK for Android). Without it, Android shows a "open in maps" card.
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    config: {
      ...(config.android?.config ?? {}),
      googleMaps: { apiKey: process.env.GOOGLE_MAPS_API_KEY ?? '' },
    },
  },
});
