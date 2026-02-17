import { DatadogFirehose, DatadogWorkflowConnection, VersionedStack, VersionedStackProps } from '@service-victoria/platform-cdk';
import { aws_stepfunctions, RemovalPolicy } from 'aws-cdk-lib';
import { LogGroup, RetentionDays } from 'aws-cdk-lib/aws-logs';
import { HostedZone } from 'aws-cdk-lib/aws-route53';
import { Construct } from 'constructs';

export interface DatadogIcpDemoAppStackProps extends VersionedStackProps {
  /**
   * The hosted zone to use for the stack, used for features that require DNS configuration. This is passed in from the main app to ensure the same hosted zone is used across stacks.
   */
  readonly hostedZone: HostedZone;

  /**
   * Whether to enable the search index bulk reindex functionality.
   * @default true
   */
  readonly enableSearchIndex?: boolean;

  /**
   * List of search indexes to include in the bulk reindex.
   * @default - primary and secondary search index with two example classes
   */
  readonly searchIndexes?: {
    [key: string]: SearchIndex;
  };

  /**
   * Whether to enable the test print feature.
   * @default false
   */
  readonly enableTestPrinter?: boolean;
}

export interface SearchIndex {
  name: string;
  classes: { [key: string]: SearchIndexClass };
}

export interface SearchIndexClass {
  name: string;
  types?: string[];
}

export class DatadogIcpDemoAppStack extends VersionedStack {
  constructor(scope: Construct, id: string, props: DatadogIcpDemoAppStackProps) {
    super(scope, id, props);

    const ddConnection = new DatadogWorkflowConnection(this, 'DatadogWorkflowConnection', {
      // Note - Connection group manually created
      // cdk acknowledge ConnectionGroupsMustHavePermissions
      connectionGroupNames: ['icp-demo'],
    });

    const ddFirehose = new DatadogFirehose(this, 'DatadogFirehose');

    if (props.enableSearchIndex ?? true) {
      const briLogGroup = new LogGroup(this, 'BulkReindexLogGroup', {
        removalPolicy: RemovalPolicy.DESTROY,
        retention: RetentionDays.ONE_DAY,
      });
      ddFirehose.streamLogGroup(briLogGroup);

      const certificateClass: SearchIndexClass = {
        name: 'Certificate',
        types: ['participation', 'courseCompletion', 'milestone'],
      };
      const printClass: SearchIndexClass = {
        name: 'Print',
        types: ['standard', 'embossed', 'framed'],
      };
      const indexes: Record<string, SearchIndex> = props.searchIndexes ?? {
        offerings: { name: 'Solr Offerings Index', classes: { certificate: certificateClass, print: printClass } },
        orders: { name: 'Solr Orders Index', classes: { certificate: certificateClass, print: printClass } },
        customers: { name: 'Solr Customers Index', classes: { customer: { name: 'Customer' } } },
      };
      const bulkReindexStateMachine = new aws_stepfunctions.StateMachine(this, 'BulkReindexStateMachine', {
        logs: {
          destination: briLogGroup,
          level: aws_stepfunctions.LogLevel.ALL,
        },
        definitionBody: aws_stepfunctions.DefinitionBody.fromChainable(new aws_stepfunctions.Pass(this, 'StartState', {
          parameters: {
            'waitTimeSeconds.$': 'States.MathRandom(10, 30)',
          },
        }).next(new aws_stepfunctions.Wait(this, 'RandomWait', {
          time: aws_stepfunctions.WaitTime.secondsPath('$.waitTimeSeconds'),
        }))),
      });
      bulkReindexStateMachine.grantRead(ddConnection);
      bulkReindexStateMachine.grantStartExecution(ddConnection);
      ddConnection.addStackFeature('bulkReindex', {
        stateMachineArn: bulkReindexStateMachine.stateMachineArn,
        indexes: indexes,
      });
    }

    if (props.enableTestPrinter ?? false) {
      ddConnection.addStackFeature('testPrint', {});
    }
  }
}
