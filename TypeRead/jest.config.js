module.exports = {
  testEnvironment: 'jsdom',
  testMatch: ['**/test/**/*.test.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/public/scripts/$1',
    '^@test/(.*)$': '<rootDir>/test/$1'
  },
  transform: {
    '^.+\\.js$': 'babel-jest'
  },
  setupFilesAfterEnv: ['<rootDir>/test/setupTests.js'],
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov'],
  collectCoverageFrom: [
    'public/scripts/**/*.js',
    '!public/scripts/vendor/**',
    '!**/node_modules/**',
    '!**/coverage/**'
  ],
  testPathIgnorePatterns: [
    '/node_modules/'
  ],
  transformIgnorePatterns: [
    '/node_modules/'
  ],
  moduleFileExtensions: ['js', 'json', 'node'],
  globals: {
    __DEV__: true
  },
  // Mock PDF.js
  moduleNameMapper: {
    '^pdfjs-dist$': '<rootDir>/__mocks__/pdfjs-dist.js'
  },
  // Setup files before the tests are run
  setupFiles: [
    '<rootDir>/test/setupJest.js'
  ]
};
