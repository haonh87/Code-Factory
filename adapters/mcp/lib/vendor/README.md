# Vendored TOML parser

Unmodified smol-toml 1.9.1; BSD-3-Clause. Source: https://github.com/squirrelchat/smol-toml. Registry: https://registry.npmjs.org/smol-toml/1.9.1.

Archive SHA-256: `4ac8392f1918c22a4366be19047cf53aa42646077d4c711b2ef73263beefb172`. Registry integrity verified before extraction. No package scripts or runtime downloads.

- `smol-toml.cjs` SHA-256: `f9029370259e9a43a2f3e64fa1d39e72f3598188380ace83a0abb8261fa33555`
- `smol-toml.LICENSE` SHA-256: `fa5659948374d4f555594f47f6da073b40dc503e921aeeece30df4362b3051a5`

Update deliberately: review upstream release and advisories, verify registry/archive integrity, replace these exact two files, update hashes, and run both adapter test suites. The parser validates whole documents but never serializes unrelated settings. Integer parsing uses BigInt; unrelated timestamp source bytes are preserved.
