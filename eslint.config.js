import js from '@eslint/js';
import comments from '@eslint-community/eslint-plugin-eslint-comments/configs';
import { defineConfig } from 'eslint/config';
import checkFile from 'eslint-plugin-check-file';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import sonarjs from 'eslint-plugin-sonarjs';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import tseslint from 'typescript-eslint';

import svelteConfig from './svelte.config.js';

// plugin types are loose (flat | legacy union): its recommended export is a flat config
const sonarRecommended = /** @type {import('eslint').Linter.Config | undefined} */ (
  sonarjs.configs?.recommended
);
if (!sonarRecommended) throw new Error('eslint-plugin-sonarjs: recommended config missing');

export default defineConfig(
  { ignores: ['dist', 'coverage', 'public/data'] },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  svelte.configs.recommended,
  sonarRecommended,
  comments.recommended,
  {
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        projectService: true,
        extraFileExtensions: ['.svelte'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { 'simple-import-sort': simpleImportSort, 'check-file': checkFile },
    rules: {
      'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 40, skipBlankLines: true, skipComments: true }],
      'max-params': ['error', 3],
      'max-depth': ['error', 3],
      'sonarjs/cognitive-complexity': ['error', 10],
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@eslint-community/eslint-comments/require-description': 'error',
      '@eslint-community/eslint-comments/no-unlimited-disable': 'error',
      '@eslint-community/eslint-comments/disable-enable-pair': 'error',
      'check-file/filename-blocklist': [
        'error',
        {
          '**/{utils,helpers,common,misc,shared}.*': '*.{ts,svelte}',
          'src/**/index.{ts,js}': '*.{ts,svelte}',
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'localStorage', message: 'localStorage only in src/lib/store.ts' },
      ],
    },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: { parserOptions: { parser: tseslint.parser, svelteConfig } },
  },
  { files: ['src/lib/store.ts'], rules: { 'no-restricted-globals': 'off' } },
  {
    // decision PLAN.md: describe() blocks and fixtures exceed these naturally
    files: ['**/*.test.ts'],
    rules: { 'max-lines-per-function': 'off', 'sonarjs/no-duplicate-string': 'off' },
  },
  { files: ['**/*.js', '**/*.cjs'], extends: [tseslint.configs.disableTypeChecked] },
);
