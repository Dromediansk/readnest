// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const eslintConfigPrettier = require("eslint-config-prettier");

module.exports = defineConfig([
  expoConfig,
  eslintConfigPrettier,
  {
    ignores: ["dist/*"],
  },
  {
    rules: {
      "import/no-default-export": "error",
    },
  },
  {
    files: ["app/**/*.tsx"],
    rules: {
      "import/no-default-export": "off",
    },
  },
]);
