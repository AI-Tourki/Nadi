import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      // Our images are local SVGs and avatars capped at 2 MB; neither gains from the image optimizer.
      "@next/next/no-img-element": "off",
    },
  },
  // Playwright's fixtures receive a function called `use`; it is not a React hook.
  { files: ["tests/**"], rules: { "react-hooks/rules-of-hooks": "off" } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "docs/**",
    "src/lib/database.types.ts",
  ]),
]);

export default eslintConfig;
