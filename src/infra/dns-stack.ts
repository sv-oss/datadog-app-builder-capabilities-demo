import { VersionedStack, VersionedStackProps } from '@service-victoria/platform-cdk';
import { HostedZone } from 'aws-cdk-lib/aws-route53';
import { Construct } from 'constructs';

interface DnsStackProps extends VersionedStackProps {
  /**
   * The domain name for the hosted zone.
   * @default 'example.com'
   */
  readonly domainName: string;
}

export class DnsStack extends VersionedStack {
  public readonly hostedZone: HostedZone;

  constructor(scope: Construct, id: string, props: DnsStackProps) {
    super(scope, id, props);

    this.hostedZone = new HostedZone(this, 'HostedZone', {
      zoneName: props.domainName,
    });
  }
}
