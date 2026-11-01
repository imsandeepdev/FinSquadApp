module.exports = {
  root: true,
  extends: '@react-native',
  // The browser prototype (own package.json, react-native-web shims) is not part of the app.
  ignorePatterns: ['prototype/'],
};
