module.exports = {
 preset: 'ts-jest',
 testEnvironment: 'node',
 testMatch: ['**/tests/extensions.test.ts','**/tests/engine.test.ts','**/tests/hafsql.test.ts','**/tests/router.test.ts','**/tests/discovery.test.ts','**/tests/drafts.test.ts','**/tests/monitoring.test.ts','**/tests/monitor-sample.test.ts','**/tests/legacy-read-adapter.test.ts','**/tests/utils/response.test.ts'],
 transform: {'^.+\\.tsx?$':['ts-jest',{tsconfig:'tsconfig.json',isolatedModules:true}]},
 verbose: true,
};
