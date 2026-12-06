/* eslint-disable */
module.exports = {
  displayName: 'api',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/apps/api',
  // lcov feeds SonarCloud; projectRoot makes its paths repo-relative (tests run in apps/api).
  coverageReporters: ['html', ['lcov', { projectRoot: '../..' }]],
};
