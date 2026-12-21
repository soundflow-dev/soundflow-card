# Changelog

## v1.0.9

- Restore music account discovery and per-provider library reads with Music
  Assistant Queue Actions 1.0 (`result` responses).
- Retain compatibility with older Queue Actions `response` payloads and leave
  other Home Assistant integration responses unchanged.
- Generate a matching `.js.gz` in both the Python and Rollup build paths to prevent
  stale compressed JavaScript from hiding an updated card.
- Synchronize the package, runtime and Python bundle version to 1.0.9.
- Add compatibility and compressed-build regression tests, plus troubleshooting
  guidance for Queue Actions connections and external library scripts.

Earlier release notes remain available in [GitHub Releases](https://github.com/soundflow-dev/soundflow-card/releases).
