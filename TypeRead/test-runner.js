#!/usr/bin/env node

/**
 * Test Runner for TypeRead
 * 
 * This script runs all tests using Jest with a custom configuration.
 * It sets up the necessary environment variables and mocks before running tests.
 */

const { execSync } = require('child_process');
const path = require('path');

// Set up environment variables
process.env.NODE_ENV = 'test';

// Path to Jest executable
const jestPath = path.join(__dirname, 'node_modules', '.bin', 'jest');

// Test files pattern
const testPattern = 'test/**/*.test.js';

// Additional Jest arguments
const jestArgs = [
  '--config=jest.config.js',
  '--coverage',
  '--verbose',
  '--colors'
];

try {
  console.log('Starting TypeRead test suite...');
  
  // Run Jest with our configuration
  const command = `"${jestPath}" "${testPattern}" ${jestArgs.join(' ')}`;
  
  console.log(`Running: ${command}\n`);
  
  const result = execSync(command, {
    stdio: 'inherit',
    env: process.env,
    cwd: __dirname
  });
  
  console.log('\n✅ All tests passed!');
  process.exit(0);
  
} catch (error) {
  console.error('\n❌ Tests failed');
  process.exit(1);
}
