import { WAFV2Client, GetRuleGroupCommand, UpdateRuleGroupCommand, Rule, Scope, UpdateRuleGroupCommandInput } from '@aws-sdk/client-wafv2';

interface Signpost {
  id: string;
  paths: string[];
  responseTemplate: string;
  templateFields: Record<string, string>;
  bypassHeaderValue: string;
}

const wafv2 = new WAFV2Client();

const ruleGroupArn = process.env.RULE_GROUP_ARN;
if (!ruleGroupArn) {
  throw new Error('RULE_GROUP_ARN environment variable not set');
}
// Parse ARN to get name and ID
// e.g. arn:aws:wafv2:us-east-1:476561138193:global/rulegroup/datadog-icp-demo-app-dev-SignpostRuleGroup/79df1e79-abf6-4bf3-aa70-d05e1ff8c508
const arnParts = ruleGroupArn.split(':')[5].split('/'); // ["global", "rulegroup", "datadog-icp-demo-app-dev-SignpostRuleGroup", "79df1e79-abf6-4bf3-aa70-d05e1ff8c508"]
const scope = arnParts[0].toLowerCase() === 'global' ? Scope.CLOUDFRONT : Scope.REGIONAL;
const name = arnParts[2];
const id = arnParts[3];

const bypassHeaderName = process.env.BYPASS_HEADER_NAME || 'x-signpost-bypass';

export const handler = async (event: { signposts: Signpost[] }): Promise<void> => {
  const { signposts } = event;


  const getRuleGroupParams = { Scope: scope, Name: name, Id: id };
  console.log('Fetching WAF rule group with params:', JSON.stringify(getRuleGroupParams, null, 2));
  // Get current rule group
  const getRuleGroupResponse = await wafv2.send(
    new GetRuleGroupCommand(getRuleGroupParams),
  );

  if (!getRuleGroupResponse.RuleGroup) {
    throw new Error('Rule group not found');
  }

  const ruleGroup = getRuleGroupResponse.RuleGroup;
  const rules: Rule[] = signposts.map((signpost, index) => {
    const rule: Rule = {
      Name: signpost.id,
      Priority: index,
      Action: {
        Block: {
          CustomResponse: {
            ResponseCode: 503,
            CustomResponseBodyKey: signpost.responseTemplate,
            ResponseHeaders: [
              {
                Name: 'server-timing',
                Value: Object.entries(signpost.templateFields)
                  .map(([key, value]) => `${key};desc="${value}"`)
                  .join(', '),
              },
            ],
          },
        },
      },
      Statement: {
        AndStatement: {
          Statements: [
            {
              // Use OR for multiple paths
              ...(signpost.paths.length === 1
                ? {
                  RegexMatchStatement: {
                    RegexString: `^${signpost.paths[0]}($|/.*)`,
                    FieldToMatch: { UriPath: {} },
                    TextTransformations: [{ Priority: 0, Type: 'LOWERCASE' }],
                  },
                }
                : {
                  OrStatement: {
                    Statements: signpost.paths.map((path) => ({
                      RegexMatchStatement: {
                        RegexString: `^${path}($|/.*)`,
                        FieldToMatch: { UriPath: {} },
                        TextTransformations: [{ Priority: 0, Type: 'LOWERCASE' }],
                      },
                    })),
                  },
                }),
            },
            {
              NotStatement: {
                Statement: {
                  ByteMatchStatement: {
                    SearchString: Buffer.from(signpost.bypassHeaderValue),
                    FieldToMatch: { SingleHeader: { Name: bypassHeaderName } },
                    TextTransformations: [{ Priority: 0, Type: 'NONE' }],
                    PositionalConstraint: 'EXACTLY' as const,
                  },
                },
              },
            },
          ],
        },
      },
      VisibilityConfig: {
        SampledRequestsEnabled: false,
        CloudWatchMetricsEnabled: true,
        MetricName: `signpost-rule-${signpost.id}`,
      },
    };
    return rule;
  });

  const updateParams: UpdateRuleGroupCommandInput = {
    Scope: scope,
    Name: name,
    Id: id,
    Rules: rules,
    VisibilityConfig: ruleGroup.VisibilityConfig,
    LockToken: getRuleGroupResponse.LockToken,
    CustomResponseBodies: ruleGroup.CustomResponseBodies,
    Description: ruleGroup.Description,
  };

  console.log('Updating WAF rule group with params:', JSON.stringify(updateParams, null, 2));

  await wafv2.send(
    new UpdateRuleGroupCommand(updateParams),
  );
};