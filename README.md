# Datadog ICP Demo App

This repository is a small AWS CDK demo app that shows how infrastructure can expose feature controls to Datadog workflows.

It is designed as a playground for experimentation, not a production template.

## What this demo shows

- A static frontend served through CloudFront + S3.
- Optional WAF-based signposting (maintenance-style responses for selected paths).
- Optional workflow-driven feature hooks exposed through a Datadog workflow connection.
- Optional Step Functions bulk-reindex simulation.
- Optional refund bucket wiring for workflow-triggered operations.

## Important note for public users

This project currently depends on internal Service Victoria components from `@service-victoria/platform-cdk`.

That means:

- You can read and learn from the code publicly.
- You may not be able to fully install, synth, or deploy the stack outside the internal environment unless you replace those constructs.

If you want a fully public version, the main path is to swap internal constructs for plain AWS CDK equivalents in `src/infra/stack.ts` and `src/infra/main.ts`.

## Project layout

```text
src/
  app/
    signposting/
      handler.ts                    # Lambda that updates WAF rule-group rules
      response-bodies/
        signposting.html            # Custom WAF response body template
    static-pages/
      index.html                    # Demo frontend
      nothing-here.html             # 404 fallback page
  infra/
    main.ts                         # CDK app entrypoint, stack instances + flags
    stack.ts                        # Main infrastructure definition
  dd-app/
    infra-control-panel-demo.json   # Datadog App Builder app definition

test/
  infra/main.test.ts                # Snapshot test for synthesized template
```

## Stack behavior at a glance

`src/infra/main.ts` creates two stacks by default:

- `datadog-icp-demo-app-dev`
- `datadog-icp-demo-app-uat`

Feature flags are passed as props per environment:

- `enableSignposts`
- `enableSearchIndex`
- `enableIpAllowlist`
- `enableRefundProcessor`

## Prerequisites

- Node.js 20.13.1+
- npm
- AWS credentials and account access (for deploy)
- Access to private/internal packages (required for full build/deploy in current form)

## Quick start

Install dependencies:

```bash
npm install
```

Run tests:

```bash
npm test
```

Synthesize CloudFormation:

```bash
npm run synth
```

Diff/deploy/destroy (environment access required):

```bash
npm run diff
npm run deploy
npm run destroy
```

## What to try

1. Toggle feature flags in `src/infra/main.ts` and re-run `npm run synth`.
2. Inspect how `ddConnection.addStackFeature(...)` in `src/infra/stack.ts` exposes feature metadata for workflows.
3. Review `src/app/signposting/handler.ts` to see how signpost rules are translated into WAF rule statements.
4. Run tests and inspect snapshots under `test/infra/__snapshots__/` to understand infrastructure drift.

## Internal dependencies and adaptation guidance

The following constructs come from internal packages and may block public use:

- `VersionedStack`
- `DatadogWorkflowConnection`
- `DatadogFirehose`
- `ServiceVicOrganization`
- `ServiceVicEnv`

To adapt this for an external/public environment, replace these with standard CDK resources and your own workflow integration points.

## Security and operational notes

- This demo creates resources with teardown-friendly settings (for example, auto-delete buckets in some cases).
- Do not copy these defaults directly into production without review.
- Use least-privilege IAM and production-safe retention/deletion settings for real systems.

## Contributing

Issues and PRs are welcome for improving the demo and documentation.

If you are contributing from outside the internal environment, documentation updates and public-compatible refactors are especially valuable.

## License

Current package metadata is set to `UNLICENSED`.

If this repo is intended for broader external use, add an explicit open-source license before distributing derivatives.