/// <reference types="astro/client" />
/// <reference types="vite-plugin-svgr/client" />

export type AssetModule = string

declare module '*.module.scss' {
  const classes: Record<string, string>
  export default classes
}

declare module '*.scss' {
  const css: string
  export default css
}

declare module '*.m4a' {
  const src: string
  export default src
}

declare module '*.jpg' {
  const src: string
  export default src
}

declare module '*.png' {
  const src: string
  export default src
}

declare module '*.gif' {
  const src: string
  export default src
}

declare module '*.svg' {
  const src: string
  export default src
}
