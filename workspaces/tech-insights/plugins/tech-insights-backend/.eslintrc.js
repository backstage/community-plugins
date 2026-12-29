module.exports = require('@backstage/cli-module-eslint/config/factory')(__dirname, {
  rules: {
    'jest/expect-expect': [
      'error',
      {
        assertFunctionNames: ['expect', 'request.**.expect'],
      },
    ],
  },
});
