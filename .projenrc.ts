import { DatadogTeam, SvAwsCdkTypeScriptAppBase } from '@service-victoria/projen-templates';
const project = new SvAwsCdkTypeScriptAppBase({
  cdkVersion: '2.236.0',
  defaultReleaseBranch: 'main',
  name: 'datadog-icp-demo-app',
  projenrcTs: true,
  team: DatadogTeam.PLATFORM_ENGINEERING,
  devDeps: [
    '@service-victoria/projen-templates',
    'html-minifier-next',
  ],
  deps: [
    '@aws-sdk/client-wafv2',
  ],
});
project.synth();
