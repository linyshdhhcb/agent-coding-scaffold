import ts from 'typescript-eslint';
export default [...ts.configs.recommended, {ignores:['dist/**','.reference-repos/**','.acs-dev/**','templates/**','node_modules/**']}];
