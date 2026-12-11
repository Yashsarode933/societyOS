/** @type {import("eslint").Linter.Config} */
module.exports = {
  root: true,
  env: {
    node: true,
    browser: true,
    es2020: true,
  },
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended', 'prettier'],
  ignorePatterns: ['node_modules/', 'dist/', '.next/', 'coverage/'],
  rules: {
    // relax unused vars to warnings to avoid failing CI for scaffolded/placeholder code
    '@typescript-eslint/no-unused-vars': [
      'warn',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
    ],
    // allow any in places while types are iterated on
    '@typescript-eslint/no-explicit-any': 'off',
    // allow empty catch blocks (used intentionally in a few places)
    'no-empty': ['error', { allowEmptyCatch: true }],
    // allow constant conditions in generator loops for streaming exports
    'no-constant-condition': 'off',
  },
};

