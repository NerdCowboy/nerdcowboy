/// <reference types="astro/client" />
/// <reference types="vite-plugin-svgr/client" />

// Must stay a script (no import/export): wildcard module declarations are ignored in module files.
declare module '*.m4a' {
  const src: string
  export default src
}
