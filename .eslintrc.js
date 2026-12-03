module.exports = {
  "env": {
    "browser": true,
    "es2021": true,
    "node": true
  },
  "ignorePatterns": ["/dist", "/schema.d.ts"],
  "extends": [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended"
  ],
  "parser": "@typescript-eslint/parser",
  "parserOptions": {
    "ecmaVersion": "latest",
    "sourceType": "module"
  },
  "plugins": [
    "@typescript-eslint"
  ],
  "rules": {
    "indent": ["error", 2],
    // The typescript-eslint version replaces the base rule. Empty arrow functions are allowed as no-op callbacks.
    "no-empty-function": "off",
    "@typescript-eslint/no-empty-function": ["warn", {"allow": ["arrowFunctions"]}],
    "no-prototype-builtins": "warn"
  },
  "overrides": [
    {
      // Plain JS files (config, mocha setup) are CommonJS
      "files": ["*.js"],
      "rules": {
        "@typescript-eslint/no-var-requires": "off"
      }
    },
    {
      // Tests stand in for untyped express req/res objects and read arbitrary fields off responses
      "files": ["*.test.ts"],
      "rules": {
        "@typescript-eslint/no-explicit-any": "off"
      }
    }
  ]
}
