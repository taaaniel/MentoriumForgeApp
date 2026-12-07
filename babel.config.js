// Expo default preset + inline `.sql` imports for Drizzle migrations
// (src/data/db/migrations/migrations.js imports the generated SQL files).
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
