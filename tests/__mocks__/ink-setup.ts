// Ink testing library setup for Jest
// This file is run before each test suite

// Mock stdout dimensions for consistent test rendering
process.stdout.columns = 80;
process.stdout.rows = 24;

// Suppress console output during tests (optional)
// global.console = {
//   ...console,
//   log: jest.fn(),
//   error: jest.fn(),
//   warn: jest.fn(),
// };
