module.exports = {
  preset: 'react-native',
  testPathIgnorePatterns: ['/node_modules/', '/helpers/'],
  setupFiles: ['<rootDir>/jest.setup.js'],
  // Tests never read the git-ignored test login (and run on a checkout without it).
  moduleNameMapper: { 'devLogin\\.local$': '<rootDir>/__tests__/helpers/devLoginStub.js' },
  // react-navigation 7 and the RN community libs ship ES modules.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-.*|gifted-charts-core|immer|@reduxjs/toolkit|redux|reselect|react-redux|redux-saga|@redux-saga)/)',
  ],
  // Whole screens are walked through in one test; 5 s is too little when the suites run side by side.
  testTimeout: 20000,
};
