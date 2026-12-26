/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  moduleFileExtensions: ["ts", "tsx", "js", "jsx"],
  transform: {
    "^.+\\.(t|j)sx?$": "@swc/jest",
  },
  transformIgnorePatterns: [
    "/node_modules/(?!next-intl|nanoid|uuid)/",
  ],
  moduleNameMapper: {
    // Map SVGs first (order matters!) so alias won't intercept
    "^@/.+\\.svg$": "<rootDir>/src/tests/__mocks__/svgrMock.js",
    "^.+\\.svg$": "<rootDir>/src/tests/__mocks__/svgrMock.js",
    "^@/(.*)$": "<rootDir>/src/$1",
    // Styles and other static assets
    "\\.(css|scss|sass)$": "<rootDir>/src/tests/__mocks__/styleMock.js",
    "\\.(png|jpe?g|gif|webp|avif)$": "<rootDir>/src/tests/__mocks__/fileMock.js",
  },
  fakeTimers: { enableGlobally: true },
  clearMocks: true,
  resetMocks: true,
  restoreMocks: true,
};