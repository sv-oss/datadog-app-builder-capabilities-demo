import { ServiceVicEnv } from '@service-victoria/platform-cdk';
import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { DnsStack } from '../../src/infra/dns-stack';
import { DatadogIcpDemoAppStack } from '../../src/infra/stack';

test('Snapshot', () => {
  const app = new App();
  const service = 'datadog-icp-demo-app';
  const dnsStack = new DnsStack(app, 'DnsStack', {
    service,
    svEnv: ServiceVicEnv.SANDBOX,
    domainName: 'example.com',
  });
  const stack = new DatadogIcpDemoAppStack(app, 'test', {
    service,
    svEnv: ServiceVicEnv.SANDBOX,
    hostedZone: dnsStack.hostedZone,
  });

  const template = Template.fromStack(stack);
  expect(template.toJSON()).toMatchSnapshot();
});