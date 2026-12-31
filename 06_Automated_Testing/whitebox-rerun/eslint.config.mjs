import tseslint from 'typescript-eslint';
// complexity 0 makes ESLint print the cyclomatic complexity of every function.
export default [{ files: ['backend/**/*.ts', 'before-fix/**/*.ts'], languageOptions: { parser: tseslint.parser }, rules: { complexity: ['warn', 0] } }];
