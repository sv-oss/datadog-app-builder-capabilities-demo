import { SvAwsCdkTypeScriptAppBase } from '@service-victoria/projen-templates';
const project = new SvAwsCdkTypeScriptAppBase({
  cdkVersion: '2.236.0',
  defaultReleaseBranch: 'main',
  devDeps: ['@service-victoria/projen-templates'],
  name: 'datadog-icp-demo-app',
  projenrcTs: true,
  team: 'DatadogTeam.PLACEHOLDER__REPLACE_ME',

  // deps: [],                /* Runtime dependencies of this module. */
  // description: undefined,  /* The description is just a string that helps people understand the purpose of the package. */
  // packageName: undefined,  /* The "name" in package.json. */
});
project.synth();