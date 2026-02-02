import { ServiceVicOrganization, ServiceVicEnv } from '@service-victoria/platform-cdk';
import { App } from 'aws-cdk-lib';
import { DatadogIcpDemoAppStack } from './stack';

// for development, use account/region from cdk cli
// const localEnvironment = {
//   account: process.env.CDK_DEFAULT_ACCOUNT,
//   region: process.env.CDK_DEFAULT_REGION
// }

const nonProdEnvironment = {
  // Replace this with the correct AWS account for your project
  account: ServiceVicOrganization.PLACEHOLDER__REPLACE_ME,
  region: 'ap-southeast-2',
};

const prodEnvironment = {
  // Replace this with the correct AWS account for your project
  account: ServiceVicOrganization.PLACEHOLDER__REPLACE_ME,
  region: 'ap-southeast-2',
};

const service = 'datadog-icp-demo-app';

const app = new App();

// declare multiple instances of your stack representing the different deployment environments
new DatadogIcpDemoAppStack(app, 'datadog-icp-demo-app-dev', {
  env: nonProdEnvironment,
  service: service,
  svEnv: ServiceVicEnv.DEV,
});

new DatadogIcpDemoAppStack(app, 'datadog-icp-demo-app-demo', {
  env: nonProdEnvironment,
  service: service,
  svEnv: ServiceVicEnv.DEMO,
});

new DatadogIcpDemoAppStack(app, 'datadog-icp-demo-app-uat', {
  env: nonProdEnvironment,
  service: service,
  svEnv: ServiceVicEnv.UAT,
});

new DatadogIcpDemoAppStack(app, 'datadog-icp-demo-app-stage', {
  env: prodEnvironment,
  service: service,
  svEnv: ServiceVicEnv.STAGE,
});

new DatadogIcpDemoAppStack(app, 'datadog-icp-demo-app-prod', {
  env: prodEnvironment,
  service: service,
  svEnv: ServiceVicEnv.PROD,
});


app.synth();
