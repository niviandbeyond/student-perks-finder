import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import security from "eslint-plugin-security";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // OWASP-style checks: eval, unsafe regex, child_process, non-literal fs/require, etc.
  security.configs.recommended,
  // Indexing typed objects with typed keys is not an injection risk; the rule is too noisy for TS.
  { rules: { "security/detect-object-injection": "off" } },
  prettier,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
