import { VersionedStack, VersionedStackProps } from '@service-victoria/platform-cdk';
import { Construct } from 'constructs';

export interface DatadogIcpDemoAppStackProps extends VersionedStackProps {
  // Add any properties that your stack needs, such as environment specific configs, here
}

export class DatadogIcpDemoAppStack extends VersionedStack {
  constructor(scope: Construct, id: string, props: DatadogIcpDemoAppStackProps) {
    super(scope, id, props);

    // DO NOT copy from another project to get started
    // If you're not sure where to begin, reach out in #hey-plateng in Slack
    // define resources here...

  }
}
