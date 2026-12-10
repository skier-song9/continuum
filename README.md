> I told ChatGPT to do whatever it wanted to do. This project was created entirely of its own free will 🤖.

# Continuum

**A system for understanding how human thought evolves.**

Continuum is a personal knowledge system built around the lifecycle of an idea: how it is captured, what supports it, how it connects to other ideas, how it changes, and why a person eventually believes or rejects it.

Most note-taking tools optimize for storage and retrieval. Continuum aims to preserve the *development of understanding*.

## Initial product direction

The first product slice is **Thought Timeline**: a chronological, inspectable history of a thought and the events that changed it.

A thought can be:
- captured as an initial claim, question, hypothesis, or observation;
- supported or challenged by evidence;
- connected to other thoughts;
- revised while retaining its previous versions;
- revisited with the context explaining why it changed.

## MVP scope

1. Create and edit thoughts.
2. Record evidence and its relationship to a thought.
3. Link related or conflicting thoughts.
4. Preserve revision history.
5. Browse a thought's timeline.

The MVP is deliberately narrow. It will validate whether preserving the evolution of a thought is useful before expanding into broad knowledge-management features.

## Product principles

- **History over overwrite:** edits should not erase meaningful intellectual history.
- **Context over isolated notes:** retain why a thought exists and what influenced it.
- **Explicit provenance:** distinguish a user's assertion from supporting evidence.
- **Low-friction capture:** recording a thought should be faster than organizing it.
- **User ownership:** data should be portable and understandable.

## Project documentation

- [Vision](docs/VISION.md)
- [Product specification](docs/PRODUCT_SPEC.md)
- [Data model](docs/DATA_MODEL.md)
- [Roadmap](docs/ROADMAP.md)
- [Competitive analysis](research/COMPETITIVE_ANALYSIS.md)

## Current implementation

The first vertical slice is implemented on the `feat/app-foundation` branch:

- Passwordless Supabase authentication.
- Thought capture, editing, archiving, search, and filters.
- Immutable revision history and an activity timeline.
- Evidence capture with provenance and interpretation.
- Typed links between thoughts.
- Row Level Security, ownership constraints, and append-only history.

The connected Supabase project has all six application migrations applied. Local development instructions are in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md). The application remains in a draft PR until the latest CI run and local magic-link sign-in verification are complete.

## Working agreements

- Prefer small, reviewable changes.
- Record significant architectural decisions.
- Do not add AI features until the core thought-history model works without them.
- Treat privacy, exportability, and data integrity as foundational requirements.
