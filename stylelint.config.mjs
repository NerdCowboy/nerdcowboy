/** @type {import('stylelint').Config} */
const config = {
  extends: ['stylelint-config-standard', 'stylelint-config-html/astro'],
  ignoreFiles: ['dist/**', '.astro/**', 'node_modules/**'],
  overrides: [
    {
      files: ['**/*.module.css'],
      rules: {
        'selector-class-pattern': [
          '^[a-z][a-zA-Z0-9]*$',
          { message: 'CSS module classes should be camelCase (styles.fooBar)' },
        ],
      },
    },
  ],
  rules: {
    'media-feature-name-unit-allowed-list': {
      '/(width|height)$/': ['em'],
    },
    // Flags unrelated selectors that merely share an element (e.g. `.a a`
    // after `.b a:hover`); too noisy to be useful for component-scoped CSS.
    'no-descending-specificity': null,
    'selector-class-pattern': [
      '^[a-z][a-z0-9]*(-[a-z0-9]+)*(--[a-z0-9]+(-[a-z0-9]+)*)?$',
      { message: 'Classes should be kebab-case (BEM --modifiers allowed)' },
    ],
    'selector-pseudo-class-no-unknown': [
      true,
      { ignorePseudoClasses: ['global'] },
    ],
    // Hairline borders, outlines, and shadows stay crisp in px; everything
    // else should scale with the user's font size.
    'unit-disallowed-list': [
      ['px'],
      {
        ignoreProperties: {
          px: [
            '/^border(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-width)?$/',
            '/^outline/',
            '/^(box|text)-shadow$/',
            '/^(backdrop-)?filter$/',
            '/^text-decoration/',
            'text-underline-offset',
            '/^-webkit-text-stroke/',
            // SVG pivots are in viewBox user units, which CSS spells as px;
            // rem would drift whenever the root font size changes.
            'transform-origin',
          ],
        },
        message: 'Use rem/em instead of px (px is only allowed for hairlines)',
      },
    ],
  },
}

export default config
