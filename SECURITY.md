# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in LendLoop, please **do not** open a public GitHub issue with exploit details, secrets, or sensitive user data.

Instead, report it privately to the repository maintainer via GitHub Security Advisories (**Security → Report a vulnerability**) on this repository. Include:

- A concise description of the vulnerability and affected files or endpoints.
- Minimal reproduction steps using synthetic data.
- Impact assessment (auth bypass, IDOR, signature verification, secret exposure, etc.).

## Security Architecture & Threat Model

For full details on LendLoop's security controls, canonical HMAC-SHA256 `v1` protocol, authorization matrix, and threat model, see [`docs/SECURITY.md`](docs/SECURITY.md).

## Supported Scope

- Authentication and authorization are enforced inside Convex (`requireUser` / `requireAdmin`).
- Bidirectional n8n ↔ Convex traffic uses separate directional secrets, `±300s` timestamp skew checks, `64 KiB` body caps, and transactional `requestId` replay guards.
- Zero credentials or secrets are committed to this repository; rotate any secret accidentally exposed in local logs or screenshots immediately.
