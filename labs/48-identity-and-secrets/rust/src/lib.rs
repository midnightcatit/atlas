//! Lab 48: a policy evaluator over roles.
//!
//! A cloud control plane authorizes every request by reading policies and answering a
//! single question: may this principal take this action on this resource. This module
//! models that decision the way the providers do. The default is deny, an explicit
//! deny overrides any allow, and a wildcard pattern stands in for a family of actions
//! or roles. The code is small on purpose, because the shape of the decision matters
//! more than the feature count.

#[derive(Clone, Debug)]
pub struct Statement {
	pub effect: Effect,
	pub roles: Vec<String>,
	pub actions: Vec<String>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Effect {
	Allow,
	Deny,
}

impl Statement {
	pub fn allow(roles: &[&str], actions: &[&str]) -> Self {
		Statement {
			effect: Effect::Allow,
			roles: roles.iter().map(|s| s.to_string()).collect(),
			actions: actions.iter().map(|s| s.to_string()).collect(),
		}
	}

	pub fn deny(roles: &[&str], actions: &[&str]) -> Self {
		Statement {
			effect: Effect::Deny,
			roles: roles.iter().map(|s| s.to_string()).collect(),
			actions: actions.iter().map(|s| s.to_string()).collect(),
		}
	}
}

/// A pattern is an exact name, `*` for everything, or a prefix glob such as `read:*`.
fn matches(patterns: &[String], value: &str) -> bool {
	patterns.iter().any(|p| {
		if p == "*" {
			true
		} else if let Some(prefix) = p.strip_suffix('*') {
			value.starts_with(prefix)
		} else {
			p == value
		}
	})
}

/// Return true only when an allow matches and no deny does. Default deny.
pub fn evaluate(statements: &[Statement], role: &str, action: &str) -> bool {
	let mut allowed = false;
	for s in statements {
		if matches(&s.roles, role) && matches(&s.actions, action) {
			if s.effect == Effect::Deny {
				return false;
			}
			allowed = true;
		}
	}
	allowed
}

/// A small policy: viewers read, editors write, admins do everything but delete.
pub fn default_policy() -> Vec<Statement> {
	vec![
		Statement::allow(&["viewer", "editor", "admin"], &["read"]),
		Statement::allow(&["editor", "admin"], &["write"]),
		Statement::allow(&["admin"], &["*"]),
		Statement::deny(&["admin"], &["delete"]),
	]
}
