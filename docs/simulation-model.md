# Simulation model

This document separates the current implementation from the intended long-term direction.

## Current implementation

`src/simulation.ts` currently models particles with:
- an identifier;
- a charge of either -1 or +1;
- a mass (currently initialized to 1);
- a world position;
- a three-component velocity.

The current acceleration calculation combines dimensionless Coulomb-like and Newtonian attraction terms using pairwise interactions. It uses a softened distance to regularize close approaches. Integration uses velocity-Verlet with a default maximum internal step of 1/240 time units. A `Simulation` can be constructed with `{ maxIntegrationStep }` to select a different positive, finite numerical step for validation or accuracy/performance experiments; this does not change the model's physical laws. Each update currently clamps the incoming frame delta to 0.05 before applying the time scale.

These constants and units are experimental numerical choices. They are not calibrated SI physics and should not be presented as a validated model of real particles.

## Important limitations

- The force calculation is all-pairs, O(n²).
- The sparse spatial index is currently a separate query structure; it does not accelerate the force solver.
- Softening changes close-range behavior. It is numerical regularization, not a claim about actual particle structure.
- Classical point-particle Coulomb dynamics do not explain stable atoms. The current demo cannot be used to claim that atoms will emerge correctly.
- The current particle properties are intentionally minimal and do not yet model quantum states, nuclei, electron shells, chemistry, or materials.
- If a separation cannot be represented as a finite JavaScript number, the current force calculation skips that interaction. This is a numerical limitation, not a physical law.

## Modeling requirements for future physics

A new model should state:
- its domain of validity and relevant scales;
- state variables and units;
- governing equations or transition rules;
- assumptions and approximations;
- conserved quantities or expected invariants, where applicable;
- known failure modes;
- reference cases and tests.

Prefer an exact, understandable baseline before introducing approximations for performance. If a faster method changes the result, quantify and test the difference rather than assuming it is harmless.

## Long-term hierarchy (not an implementation schedule)

Potential layers include particle and field models, nuclear structure, atoms, chemistry, materials, complex chemistry, and eventually living systems and ecosystems. These layers should be introduced only when their models are sufficiently specified and their interfaces to lower-level models are clear.

The existence of a higher-level layer must not guarantee that a particular object or outcome forms.

## Current model's testable pair invariants

For the current equal-mass setup, the pair coefficient used by the solver is

`C = 18 q_i q_j - 2 m_i m_j`

and the softened pair potential corresponding to its force direction is

`U(r) = C / sqrt(r² + 0.35²)`.

The solver's pair force is the negative gradient of this potential. The automated tests check the resulting like-charge repulsion and unlike-charge attraction for the current constants, plus momentum balance for an isolated equal-mass pair and bounded total-energy drift in a ten-time-unit run. A timestep-convergence test compares endpoint states at successively halved integration steps against a finer numerical reference and checks for the expected approximately second-order error reduction.

These are consistency checks for this particular softened, dimensionless model—not evidence that it accurately describes real charged particles. The energy test evaluates kinetic energy plus the pair potential above. The convergence test checks the numerical order of the integrator for one smooth, isolated two-particle trajectory; its fine-step run is a numerical reference, not an exact analytical solution. Tolerances should be revisited if the integrator, constants, units, or force law change.
