import { spawnSync } from 'child_process';
import { readFileSync } from 'fs';
import { DatadogFirehose, DatadogWorkflowConnection, VersionedStack, VersionedStackProps } from '@service-victoria/platform-cdk';
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';

export interface DatadogIcpDemoAppStackProps extends VersionedStackProps {
  /**
   * The hosted zone to use for the stack, used for features that require DNS configuration. This is passed in from the main app to ensure the same hosted zone is used across stacks.
   */
  readonly hostedZone: cdk.aws_route53.IHostedZone;

  /**
   * Whether to enable the search index bulk reindex functionality.
   * @default true
   */
  readonly enableSearchIndex?: boolean;

  /**
   * List of search indexes to include in the bulk reindex.
   * @default - primary and secondary search index with two example classes
   */
  readonly searchIndexes?: Record<string, SearchIndex>;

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
      this.createSearchIndexResources(ddConnection, ddFirehose, props.searchIndexes);
    }
    if (props.enableTestPrinter ?? false) {
      ddConnection.addStackFeature('testPrint', {});
    }

    const websiteBucket = new cdk.aws_s3.Bucket(this, 'WebsiteBucket', {
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // Minify the signposting HTML using a local bundling step with html-minifier-next to avoid exceeding 4KB limit for WAF custom response bodies.
    const signpostAsset = new cdk.AssetStaging(this, 'SignpostAsset', {
      sourcePath: 'src/app/signposting',
      bundling: {
        image: cdk.DockerImage.fromRegistry('node:24-alpine'),
        local: {
          tryBundle(outputDir: string, _options: cdk.BundlingOptions): boolean {
            console.log(outputDir);
            // Just copy the file to the output directory since we don't actually need to bundle it
            spawnSync('npx', ['-y', 'html-minifier-next', '--preset', 'comprehensive', '-I', 'src/app/signposting', '-O', outputDir]);
            return true;
          },
        },
      },
    });

    const signpostRuleGroup = new cdk.aws_wafv2.CfnRuleGroup(this, 'SignpostRuleGroup', {
      description: 'Rule group to block requests to signposted paths',
      capacity: 120, // This allows for 20 rules in the group
      scope: 'CLOUDFRONT',
      visibilityConfig: {
        cloudWatchMetricsEnabled: false,
        sampledRequestsEnabled: false,
        metricName: 'SignpostRuleGroup',
      },
      name: `${this.stackName}-SignpostRuleGroup`,
      customResponseBodies: {
        signpost: {
          content: readFileSync(`${signpostAsset.absoluteStagedPath}/signposting.html`, 'utf8'),
          contentType: 'TEXT_HTML',
        },
      },
    });

    const webAcl = new cdk.aws_wafv2.CfnWebACL(this, 'WebAcl', {
      defaultAction: { allow: {} },
      scope: 'CLOUDFRONT',
      visibilityConfig: {
        cloudWatchMetricsEnabled: false,
        sampledRequestsEnabled: false,
        metricName: `${this.stackName}-WebAcl`,
      },
      name: `${this.stackName}-WebAcl`,
      rules: [{
        name: 'SignpostRules',
        overrideAction: { none: {} },
        visibilityConfig: {
          cloudWatchMetricsEnabled: false,
          sampledRequestsEnabled: false,
          metricName: 'SignpostRules',
        },
        statement: {
          ruleGroupReferenceStatement: {
            arn: signpostRuleGroup.attrArn,
          },
        },
        priority: 0,
      }],
    });

    const distribution = new cdk.aws_cloudfront.Distribution(this, 'FrontendDistribution', {
      defaultBehavior: { origin: cdk.aws_cloudfront_origins.S3BucketOrigin.withOriginAccessControl(websiteBucket) },
      defaultRootObject: 'index.html',
      webAclId: webAcl.attrArn,
    });

    new cdk.aws_s3_deployment.BucketDeployment(this, 'DeployWebsite', {
      destinationBucket: websiteBucket,
      sources: [cdk.aws_s3_deployment.Source.asset('src/app/static-pages')],
      retainOnDelete: false,
      distribution: distribution,
      waitForDistributionInvalidation: false,
    });

    new cdk.CfnOutput(this, 'DistributionDomainName', {
      value: distribution.distributionDomainName,
    });
  }

  private createSearchIndexResources(
    ddConnection: DatadogWorkflowConnection,
    ddFirehose: DatadogFirehose,
    searchIndexes?: Record<string, SearchIndex>) {
    const briLogGroup = new cdk.aws_logs.LogGroup(this, 'BulkReindexLogGroup', {
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      retention: cdk.aws_logs.RetentionDays.ONE_DAY,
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
    const indexes: Record<string, SearchIndex> = searchIndexes ?? {
      offerings: { name: 'Solr Offerings Index', classes: { certificate: certificateClass, print: printClass } },
      orders: { name: 'Solr Orders Index', classes: { certificate: certificateClass, print: printClass } },
      customers: { name: 'Solr Customers Index', classes: { customer: { name: 'Customer' } } },
    };
    const bulkReindexStateMachine = new cdk.aws_stepfunctions.StateMachine(this, 'BulkReindexStateMachine', {
      logs: {
        destination: briLogGroup,
        level: cdk.aws_stepfunctions.LogLevel.ALL,
      },
      definitionBody: cdk.aws_stepfunctions.DefinitionBody.fromChainable(new cdk.aws_stepfunctions.Pass(this, 'StartState', {
        parameters: {
          'waitTimeSeconds.$': 'States.MathRandom(10, 30)',
        },
      }).next(new cdk.aws_stepfunctions.Wait(this, 'RandomWait', {
        time: cdk.aws_stepfunctions.WaitTime.secondsPath('$.waitTimeSeconds'),
      }))),
    });
    bulkReindexStateMachine.grantRead(ddConnection);
    bulkReindexStateMachine.grantStartExecution(ddConnection);
    ddConnection.addStackFeature('bulkReindex', {
      stateMachineArn: bulkReindexStateMachine.stateMachineArn,
      indexes: indexes,
    });
  }
}
