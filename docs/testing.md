# Testing and validation

## Automated workflow

Tests live in `testing/` and are run by GitHub Actions on pushes to `main`. The workflow runs the test command and production build before deployment. A failed test or build blocks deployment.

No local terminal is required for this repository's GitHub-based validation process.

## Test layers

- Coordinate tests: normalization, cell boundaries, large origins, and local differences.
- Simulation tests: force direction, equal-and-opposite interactions, finite state, and eventually numerical convergence and conservation properties.
- Spatial-index tests: bucket assignment, radius-query correctness, and large-coordinate behavior.
- Architecture tests (future): verify that simulation modules do not import rendering or browser dependencies.

## Scientific validation

Passing unit tests proves only the properties those tests check. It does not prove that a model accurately describes nature.

Where possible, compare models against independent reference cases, analytic solutions, published measurements, or higher-accuracy numerical baselines. Record tolerances and the reason they are appropriate.

## Required practice

- Add regression tests for bugs.
- Test boundary cases, not only typical examples.
- Separate numerical stability tests from physical-validity tests.
- Label tests that check internal consistency versus tests that compare against real-world evidence.
- Never describe a model as scientifically validated merely because the build and tests pass.
