//! Pin the decisions to known answers, so default deny, explicit deny over allow, and
//! the wildcard are checked and not asserted.

use rbac::{default_policy, evaluate, Statement};

#[test]
fn a_viewer_reads_but_does_not_write() {
	let p = default_policy();
	assert!(evaluate(&p, "viewer", "read"));
	assert!(!evaluate(&p, "viewer", "write"));
}

#[test]
fn an_editor_reads_and_writes_but_does_not_delete() {
	let p = default_policy();
	assert!(evaluate(&p, "editor", "read"));
	assert!(evaluate(&p, "editor", "write"));
	assert!(!evaluate(&p, "editor", "delete"));
}

#[test]
fn an_admin_is_denied_delete_by_an_explicit_deny() {
	let p = default_policy();
	assert!(evaluate(&p, "admin", "read"));
	assert!(evaluate(&p, "admin", "write"));
	assert!(evaluate(&p, "admin", "manage"));
	// The broad allow grants everything; the explicit deny still wins.
	assert!(!evaluate(&p, "admin", "delete"));
}

#[test]
fn default_deny_for_an_unknown_role_or_action() {
	let p = default_policy();
	assert!(!evaluate(&p, "ghost", "read"));
	// A viewer has no wildcard, so an action no rule grants falls through to deny.
	assert!(!evaluate(&p, "viewer", "launch-missiles"));
}

#[test]
fn a_wildcard_matches_a_family_of_actions() {
	let p = vec![Statement::allow(&["reader"], &["read:*"])];
	assert!(evaluate(&p, "reader", "read:docs"));
	assert!(evaluate(&p, "reader", "read:billing"));
	assert!(!evaluate(&p, "reader", "write:docs"));
}
