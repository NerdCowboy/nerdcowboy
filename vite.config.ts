import cloudflare from '@cloudflare/oxlint-config'
import { defineConfig } from 'vite-plus'

export default defineConfig({
  fmt: {
    ignorePatterns: [
      'dist/**',
      '.astro/**',
      'pnpm-lock.yaml',
      'content/blog/drafts/**',
    ],
    printWidth: 80,
    semi: false,
    singleQuote: true,
    trailingComma: 'es5',
  },
  /**
   * @cloudflare/oxlint-config (AI / type-aware) + every Oxlint category on deny.
   *
   * Stack-incompatible or content-site-impossible rules are the only offs.
   * Everything else stays as error — prefer fixing code over weakening rules.
   */
  lint: {
    categories: {
      correctness: 'error',
      nursery: 'error',
      pedantic: 'error',
      perf: 'error',
      restriction: 'error',
      style: 'error',
      suspicious: 'error',
    },
    env: {
      ...cloudflare.env,
      browser: true,
      node: true,
    },
    extends: [cloudflare],
    ignorePatterns: [
      ...cloudflare.ignorePatterns,
      '**/.astro/**',
      '**/.history/**',
      '**/content/**',
      '**/db_cluster.backup/**',
      '**/dist/**',
      '**/public/**',
      '**/supabase/**',
    ],
    jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
    options: {
      reportUnusedDisableDirectives: 'error',
      typeAware: true,
      typeCheck: true,
    },
    overrides: [
      {
        env: {
          astro: true,
        },
        files: ['**/*.astro'],
        rules: {
          'import/no-unassigned-import': 'off',
          'import/unambiguous': 'off',
          'vitest/require-hook': 'off',
        },
      },
      {
        files: ['**/*.{tsx,jsx}'],
        rules: {
          '@typescript-eslint/no-misused-promises': [
            'error',
            { checksVoidReturn: { attributes: false } },
          ],
          'react/function-component-definition': [
            'error',
            { namedComponents: 'function-expression' },
          ],
          'typescript/no-misused-promises': [
            'error',
            { checksVoidReturn: { attributes: false } },
          ],
        },
      },
      {
        files: ['**/*.d.ts'],
        rules: {
          'import/no-default-export': 'off',
          // Ambient wildcard modules (`*.m4a`) only work from script files.
          'import/unambiguous': 'off',
        },
      },
      {
        files: [
          'astro.config.*',
          'playwright.config.*',
          'stylelint.config.*',
          'vite.config.*',
          'src/pages/**/*.{ts,tsx,js,jsx}',
        ],
        rules: {
          'import/no-default-export': 'off',
          'import/no-named-export': 'off',
          'import/prefer-default-export': 'off',
        },
      },
      {
        files: ['**/*.test.ts', '**/*.spec.ts'],
        rules: {
          'unicorn/numeric-separators-style': 'off',
          'vitest/no-importing-vitest-globals': 'off',
          'vitest/padding-around-all': 'off',
          'vitest/padding-around-expect-groups': 'off',
          // Contradicts prefer-called-once, which keeps toHaveBeenCalledOnce().
          'vitest/prefer-called-times': 'off',
          'vitest/prefer-describe-function-title': 'off',
          'vitest/prefer-expect-assertions': 'off',
          'vitest/prefer-importing-vitest-globals': 'off',
          'vitest/prefer-lowercase-title': 'off',
          'vitest/prefer-strict-boolean-matchers': 'off',
          'vitest/prefer-to-be-falsy': 'off',
          'vitest/prefer-to-be-truthy': 'off',
          'vitest/require-test-timeout': 'off',
        },
      },
    ],
    plugins: [
      'import',
      'jsx-a11y',
      'node',
      'oxc',
      'promise',
      'react',
      'react-perf',
      'typescript',
      'unicorn',
    ],
    rules: {
      'eslint/capitalized-comments': 'off',
      'eslint/id-length': 'off',
      'eslint/max-lines-per-function': 'off',
      'eslint/max-statements': 'off',
      'eslint/no-duplicate-imports': 'off',
      'eslint/no-inline-comments': 'off',
      'eslint/no-magic-numbers': 'off',
      'eslint/one-var': 'off',
      'eslint/sort-imports': 'off',
      'import/exports-last': 'off',
      'import/group-exports': 'off',
      'import/no-default-export': 'error',
      'import/no-named-export': 'off',
      'import/no-nodejs-modules': 'off',
      'import/no-relative-parent-imports': 'off',
      'import/prefer-default-export': 'off',
      'node/no-top-level-await': 'off',
      'oxc/no-async-await': 'off',
      'oxc/no-rest-spread-properties': 'off',
      'promise/prefer-await-to-then': 'off',
      'react/forbid-component-props': 'off',
      'react/jsx-filename-extension': 'off',
      'react/jsx-max-depth': 'off',
      'react/jsx-no-literals': 'off',
      'react/jsx-props-no-spreading': 'off',
      'react/no-multi-comp': 'off',
      'react/react-in-jsx-scope': 'off',
      'typescript/no-unsafe-type-assertion': 'off',
      'typescript/prefer-readonly-parameter-types': 'off',
      'unicorn/filename-case': 'off',
      'unicorn/no-null': 'off',
      'vite-plus/prefer-vite-plus-imports': 'error',
    },
  },
  test: {
    coverage: {
      exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.d.ts'],
      include: ['src/**/*.{ts,tsx}'],
      provider: 'v8',
      thresholds: { 100: true },
    },
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
