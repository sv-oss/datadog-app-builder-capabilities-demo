import { ServiceVicOrganization, ServiceVicEnv } from '@service-victoria/platform-cdk';
import { App } from 'aws-cdk-lib';
import { DnsStack } from './dns-stack';
import { DatadogIcpDemoAppStack } from './stack';

const nonProdEnvironment = {
  // Replace this with the correct AWS account for your project
  account: ServiceVicOrganization.SERVICEVICTORIA_TURBOENCABULATOR_NONPRODUCTION,
  region: 'us-east-1',
};

const service = 'datadog-icp-demo-app';

const app = new App();

// Create DNS stack first to ensure the hosted zone is available for the app stack
const dnsStack = new DnsStack(app, 'datadog-icp-demo-dns-nonprod', {
  env: {
    account: ServiceVicOrganization.SERVICEVICTORIA_TURBOENCABULATOR_NONPRODUCTION,
    region: 'ap-southeast-2',
  },
  service: service,
  svEnv: ServiceVicEnv.PLATFORM_NONPROD,
  domainName: 'icpdemo.service.vic.gov.au',
});

// Create app stacks for different environments
new DatadogIcpDemoAppStack(app, 'datadog-icp-demo-app-dev', {
  env: nonProdEnvironment,
  service: service,
  svEnv: ServiceVicEnv.DEV,
  hostedZone: dnsStack.hostedZone,
});

new DatadogIcpDemoAppStack(app, 'datadog-icp-demo-app-uat', {
  env: nonProdEnvironment,
  service: service,
  svEnv: ServiceVicEnv.UAT,
  hostedZone: dnsStack.hostedZone,
  enableTestPrinter: true,
});

app.synth();
