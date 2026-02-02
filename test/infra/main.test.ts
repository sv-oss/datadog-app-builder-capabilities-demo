import { ServiceVicEnv } from '@service-victoria/platform-cdk';
import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { DatadogIcpDemoAppStack } from '../../src/infra/stack';

test('Snapshot', () => {
  const app = new App();
  const stack = new DatadogIcpDemoAppStack(app, 'test', {
    service: 'datadog-icp-demo-app',
    svEnv: ServiceVicEnv.SANDBOX,
  });

  const template = Template.fromStack(stack);
  expect(template.toJSON()).toMatchSnapshot();
});