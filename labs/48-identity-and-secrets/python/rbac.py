"""Lab 48: a policy evaluator over roles.

A cloud control plane authorizes every request by reading policies and answering a
single question: may this principal take this action on this resource. This module
models that decision the way the providers do. The default is deny, an explicit deny
overrides any allow, and a wildcard pattern stands in for a family of actions or
roles. The code is small on purpose, because the shape of the decision matters more
than the feature count.
"""

from __future__ import annotations

from dataclasses import dataclass
from fnmatch import fnmatchcase


@dataclass
class Statement:
    effect: str  # 'allow' or 'deny'
    roles: list[str]
    actions: list[str]


def _match(patterns: list[str], value: str) -> bool:
    """A pattern is an exact name, `*` for everything, or a glob such as `read:*`."""
    return any(p == '*' or fnmatchcase(value, p) for p in patterns)


def evaluate(statements: list[Statement], role: str, action: str) -> bool:
    """Return True only when an allow matches and no deny does. Default deny."""
    allowed = False
    for s in statements:
        if _match(s.roles, role) and _match(s.actions, action):
            if s.effect == 'deny':
                return False
            allowed = True
    return allowed


def default_policy() -> list[Statement]:
    """A small policy: viewers read, editors write, admins do everything but delete."""
    return [
        Statement('allow', ['viewer', 'editor', 'admin'], ['read']),
        Statement('allow', ['editor', 'admin'], ['write']),
        Statement('allow', ['admin'], ['*']),
        Statement('deny', ['admin'], ['delete']),
    ]
