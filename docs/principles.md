# Foundational principles

These principles guide architectural and scientific decisions across the project.

## 1. The simulation is the world

The authoritative world state exists independently of any camera, display, or user interface. An entity does not stop existing because it is outside the current view or too large, small, distant, or numerous to draw individually.

Rendering is an observation of the simulation, not the source of reality.

## 2. Simulate causes, not desired outcomes

We define rules and initial conditions that determine what can happen. We do not force the history toward a preferred result.

For example, the simulation must not guarantee that stars, planets, chemistry, or life appear. A universe may remain simple or lifeless. Different outcomes should follow from the same declared rules and differing initial conditions or stochastic events.

## 3. Approximate honestly

Complete physical fidelity at every scale is not a realistic near-term goal. Approximate models are acceptable when their assumptions and limits are explicit, their causal behavior is defensible for their intended domain, and they can be tested against independent expectations.

An approximation must not quietly predetermine the outcome it is supposed to explain.

## 4. Separate reality from its representations

The same simulated world should be observable through different views: detailed inspection, large-scale overview, scientific measurements, or first-person exploration. These are perspectives on one authoritative state, not separate realities unless a separate rule system or universe is explicitly created.

## 5. Support open-ended exploration

The project has no required final state. It should support observing, creating, experimenting, managing, and participating in the world without assuming one fixed player role.

Creation tools may initialize a universe from broad initial conditions or introduce a chosen object directly. Those are different ways of setting initial conditions, not reasons to hard-code subsequent history.

## 6. Build from lower-level explanations

Higher-level behavior should be grounded in lower-level rules or clearly documented effective models. A periodic table, for example, should ultimately be represented by the modeled properties and interactions of atoms rather than an unrelated hand-authored list of outcomes.

Reuse generalized models when their assumptions apply; do not claim that a model is valid for combinations it has not been justified or tested against.

## 7. Preserve scientific uncertainty

Where science is incomplete, the simulation should expose the uncertainty and use a clearly bounded research approximation. In particular, the origin of life is not a solved recipe that can responsibly be encoded as a guaranteed sequence.
