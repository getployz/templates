# Sentry

Self-hosted [Sentry](https://sentry.io) 26.11.0, the feature-complete stack from
[getsentry/self-hosted](https://github.com/getsentry/self-hosted): errors, performance,
profiling, session replays, crons, uptime and user feedback.

Attachments, the event nodestore and profiles are stored in a bundled S3-compatible store
(SeaweedFS), so every Sentry container is stateless. Postgres, ClickHouse, Kafka, Redis,
SeaweedFS and the task broker keep data on volumes.

Sentry needs a large server: at least 16 GB of memory and 4 CPUs.
