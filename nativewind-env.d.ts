/// <reference types="nativewind/types" />

// NativeWind ships no ambient declaration for CSS entrypoints, so the
// `import "./global.css"` side-effect in index.ts has nothing to resolve to.
declare module "*.css";
