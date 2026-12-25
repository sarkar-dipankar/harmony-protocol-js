# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

Version 0.1.0 is on npm (published 2025-09-25) but has no git tag. The next tagged release should use a new version number.

### Added

- TypeScript/JavaScript implementation of OpenAI's Harmony response format: conversations, messages, roles and channels (analysis, commentary, final).
- Token encoding and decoding with tiktoken (`o200k_base`) and the Harmony special tokens.
- Streaming parser for incremental token-by-token output.
- Tool definitions with namespaces and JSON schema validation.
- Output renderers for text, Markdown, HTML, JSON and CSV.
- Examples and guides for getting started, streaming UIs, OpenAI integration and migrating from the Rust implementation.
- Apache-2.0 LICENSE file, matching the licence already declared in `package.json` and the README.

[Unreleased]: https://github.com/sarkar-dipankar/harmony-protocol-js/commits/main
