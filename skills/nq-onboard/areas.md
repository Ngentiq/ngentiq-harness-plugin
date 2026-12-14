<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Areas

Each row is one area. The key is a key in `.ngentiq/config.yml`, and the default is its value when the file lacks the key. The evidence column names the kind of file that shows the area applies. Its tool and file names are examples, and any file of the same kind counts. The records column lists what the area's document covers.

| Area | Key | Default | Output file | Evidence | Records |
|------|-----|---------|-------------|----------|---------|
| `coding` | `standards.coding.enabled` | true | `standards/coding.md` | Source files, such as `*.ts`, `*.py`, `*.cs` or `*.go` | Naming, file and module layout, error handling, import order, formatter and lint configuration, comments |
| `testing` | `standards.testing.enabled` | true | `standards/testing.md` | Test files, such as `*.test.ts`, `test_*.py` or `*_test.go`, or a `tests/` folder | Test framework, test file names and locations, the levels of test in use and what each covers, which dependencies run for real and which are replaced, test structure, assertions, mocks and fixtures, the test command, the coverage command |
| `architecture` | `standards.architecture.enabled` | true | `standards/architecture.md` | Source files in two or more folders that import each other | Each layer or module with the paths it covers, the allowed import directions, module ownership, each exception to a boundary, entry points |
| `api` | `standards.api.enabled` | false | `standards/api.md` | Route or controller files, such as a router module, a controller class or an API description file | Route layout, request validation, response shape, error responses and status codes, authentication, versioning |
| `database` | `standards.database.enabled` | false | `standards/database.md` | Schema, migration or model files, such as a `migrations/` folder, ORM model classes or `*.sql` files | Schema location, migration names and order, the data access layer, transactions, table and column names |
| `style_guide` | `standards.style_guide.enabled` | false | `standards/style_guide.md` | User interface components or style sheets, such as `*.tsx`, `*.vue`, `*.css` or `*.scss` files | Component structure, styling method, design tokens, component names, accessibility attributes |
| `cicd` | `infrastructure.cicd.enabled` | false | `standards/cicd.md` | Pipeline definitions, such as a `*.yml` pipeline definition file or a `Jenkinsfile` | Triggers, jobs and their order, required checks, caching, build outputs, the names of the secrets each job uses |
| `environment` | `infrastructure.environment.enabled` | false | `standards/environment.md` | Environment files, such as `.env.example`, `docker-compose.yml` or a devcontainer file | Each variable and the file that reads it, configuration loading, files for each environment, local setup |
| `deployment` | `infrastructure.deployment.enabled` | false | `standards/deployment.md` | Deployment files, such as a `Dockerfile`, `*.tf` files, cluster manifests or deploy scripts | The built artifact, deploy targets, deploy steps, rollback, release versions |
| `observability` | `infrastructure.observability.enabled` | false | `standards/observability.md` | Logging, metrics or tracing setup, such as a logger module or a metrics client | Logger and log format, log levels, metrics, tracing, health checks, alert definitions |
