# Tests

Tests verify behavior and documented guarantees.

Simulation tests must run without rendering. Tests should cover deterministic behavior where applicable, state transitions, numerical invariants, persistence, and subsystem contracts.

The local browser development environment is intended to run routine tests without requiring a GitHub Actions workflow for each edit.

## Browser preview fixtures

- `fixtures/module-runner/index.html` exercises the experimental local ES-module runner.
- It checks a module entry point, two static local imports, named exports, and a literal dynamic import.
- To try it, open the repository folder in the local editor, open `tests/fixtures/module-runner/index.html`, and select **Run Project**.
- Expected output includes a greeting, the result `2 + 3 = 5`, and a message confirming the dynamic import loaded.

No test framework has been selected or implemented yet. The fixture is a manual browser compatibility check, not an automated test.
