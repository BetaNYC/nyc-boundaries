import js from '@eslint/js';
import globals from 'globals';
import svelte from 'eslint-plugin-svelte';
import ts from 'typescript-eslint';

export default ts.config(
  { ignores: ['dist'] },
  js.configs.recommended,
  ts.configs.recommended,
  svelte.configs.recommended,
  { languageOptions: { globals: globals.browser } },
  {
    files: ['**/*.svelte'],
    languageOptions: { parserOptions: { parser: ts.parser } },
    rules: {
      // Effects name a store on its own line to depend on it
      '@typescript-eslint/no-unused-expressions': 'off',
      // Misreads variables that a reactive block keeps between runs
      'no-useless-assignment': 'off',
      // A duplicate key throws, and district names aren't guaranteed unique
      'svelte/require-each-key': 'off'
    }
  },
  {
    // TypeScript reports undefined names itself
    rules: { 'no-undef': 'off' }
  }
);
