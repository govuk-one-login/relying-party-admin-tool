# relying-party-admin-tool

You should install the [pre-commit](http://pre-commit.com/) config by running `pre-commit install` in the root of the repository.

Use `npm run install-all` to install packages.

## Running tests

### Unit tests

Use `npm run test:unit` to run unit tests.
Use `npm run test:coverage` to see the test coverage from unit tests.

### UI tests

To run UI tests, read the README in `/tests/ui-tests`.

### Integration tests

To run integration tests, you need to run the application locally:

```bash
npm run dev:ci
npm run test:integration
```

If you are getting a `CredentialsProviderError: The SSO session associated with this profile has expired. To refresh this SSO session run aws sso login with the corresponding profile. ` error, run `unset AWS_PROFILE` and then `npm run floci:up`.

## Running the application locally

To run the application locally, you'll need to run it alongside the [oidc stub](https://github.com/govuk-one-login/oidc-development-stub). To do this, clone the stub in the folder next to it, so you have the following:

```text
some-folder/
├── relying-party-admin-tool/
└── oidc-development-stub/
```

To get started running locally copy the `.env.example` from this repo and populate the values. To generate a valid EC signing key for the `LOCAL_PROVIDER_EC_SIGNING_KEY`, run the following command: `openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:prime256v1` and paste the output into you `.env`. Copy the example stub config to `config.local.json` in the oidc-development-stub folder.

Once this is done, you should be able to run the app, the oidc stub and floci locally by running `npm run dev`. This automatically updates once you change code in either the stub or the app. It also rebuilds if the dependencies change.

## Development

You should install the [pre-commit](http://pre-commit.com/) config by running `pre-commit install` in the root of the repository.

## Pipeline tests

To test pipeline tests, you can run them against dev. This requires a few small infra changes

- Add "dev" to the list of environments where the TestImageRepository properties are defined in the `pipelines.tf` file.

```
TestImageRepositoryNames        = contains(["dev", "build"], var.environment) ? var.repository_name : ""
TestImageRepositoryUri          = contains(["dev", "build"], var.environment) ? aws_cloudformation_stack.test_image_ecr_stack.outputs["TestRunnerImageEcrRepositoryUri"] : "none"
RunTestContainerInVPC           = contains(["dev", "build"], var.environment) ? "True" : "False"
```

- Add "dev" to the list of environments of these properties in the `spoke_vpc.tf` file.

```
CloudFormationEndpointEnabled = contains(["dev", "build"], var.environment) ? "Yes" : "No" # Required for acceptance tests to run when inside the VPC
CloudWatchLogsApiEnabled      = contains(["dev", "build"], var.environment) ? "Yes" : "No" # Required for acceptance tests to run when inside the VPC
SSMApiEnabled                 = contains(["dev", "build"], var.environment) ? "Yes" : "No" # Required for acceptance tests to run when inside the VPC
S3ApiEnabled                  = contains(["dev", "build"], var.environment) ? "Yes" : "No" # Required for acceptance tests to run when inside the VPC
AllowedDomains                = contains(["dev", "build"], var.environment) ? "*.sign-in.service.gov.uk" : "" # Required for acceptance tests to run when inside the VPC
```

- Follow the infra README to deploy these changes to dev.
- Run the deploy to dev GHA manually for your branch, and tick the `Push test image` box.

The test step in the pipeline should run now! To revert the pipeline changes just revert the changes you made to `pipelines.tf` and deploy them to dev again.
