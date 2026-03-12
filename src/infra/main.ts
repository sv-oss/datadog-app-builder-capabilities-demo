import { ServiceVicOrganization, ServiceVicEnv } from '@service-victoria/platform-cdk';
import { App } from 'aws-cdk-lib';
import { DatadogIcpDemoAppStack } from './stack';

const nonProdEnvironment = {
  // Replace this with the correct AWS account for your project
  account: ServiceVicOrganization.SERVICEVICTORIA_TURBOENCABULATOR_NONPRODUCTION,
  region: 'us-east-1',
};

const service = 'datadog-icp-demo-app';

const app = new App();

// Create app stacks for different environments
new DatadogIcpDemoAppStack(app, 'datadog-icp-demo-app-dev', {
  env: nonProdEnvironment,
  service: service,
  svEnv: ServiceVicEnv.DEV,
  enableSignposts: true,
  enableSearchIndex: true,
  enableIpAllowlist: false,
  enableRefundProcessor: false,
});

new DatadogIcpDemoAppStack(app, 'datadog-icp-demo-app-uat', {
  env: nonProdEnvironment,
  service: service,
  svEnv: ServiceVicEnv.UAT,
  enableSignposts: true,
  enableSearchIndex: true,
  enableIpAllowlist: true,
  enableRefundProcessor: true,
});

app.synth();
