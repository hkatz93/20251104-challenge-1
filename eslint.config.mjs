import js from "@eslint/js";
import globals from "globals";
import { defineConfig } from "eslint/config";

export default defineConfig([
  // Base config for all JS files
  {
    files: ["**/*.{js,mjs,cjs}"],
    plugins: { js },
    extends: ["js/recommended"],
    languageOptions: {
      globals: {
        ...globals.node,   // Node.js globals (process, require, etc.)
        ...globals.es2022  // Modern JS globals
      },
      ecmaVersion: 2022,
      sourceType: "commonjs"
    }
  },

  // ✅ Jest-specific override
  {
    files: [
      "**/__tests__/**/*.{js,mjs,cjs}",
      "**/*.test.{js,mjs,cjs}"
    ],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest   // <-- This is the key addition
      }
    }
  }
]);
