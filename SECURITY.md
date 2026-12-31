# Reporting a security issue

For an issue that might expose user data or affect downstream apps, use **Security → Report a vulnerability** on GitHub if available. If private reporting is unavailable, open an issue asking a maintainer to enable it. Leave sensitive details out of the public issue.

Include the version, runtime, a small synthetic input and the observed effect in your private report. Do not send access tokens, recordings or personal reading histories.

The library works on numbers and caller-provided event identifiers. The host app controls storage, access to media and event routing. Treat session data restored from storage as untrusted input.
