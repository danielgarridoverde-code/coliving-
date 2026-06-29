'use strict';
const tsPlugin = require('@typescript-eslint/eslint-plugin');

module.exports = [
  // Global ignores — dist/, frontend/ (own ESLint via next build), scripts/ (plain JS)
  { ignores: ['dist/**', 'frontend/**', 'scripts/**'] },

  // @typescript-eslint/recommended scoped to *.ts files (includes parser setup)
  ...tsPlugin.configs['flat/recommended'],

  // Project-specific overrides for src/ and test/
  {
    files: ['src/**/*.ts', 'test/**/*.ts'],
    rules: {
      // JSONB columns and some Express/NestJS APIs legitimately require `any`
      '@typescript-eslint/no-explicit-any': 'warn',
      // Catch unused variables; underscore-prefix exempts intentional placeholders
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // NestJS decorators produce metadata side-effects that look unused to the analyser
      '@typescript-eslint/no-empty-object-type': 'warn',
    },
  },
];
