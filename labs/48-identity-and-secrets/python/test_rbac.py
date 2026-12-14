"""Pin the decisions to known answers, so default deny, explicit deny over allow, and
the wildcard are checked and not asserted."""

from rbac import Statement, default_policy, evaluate


def test_viewer_reads_but_does_not_write():
    p = default_policy()
    assert evaluate(p, 'viewer', 'read')
    assert not evaluate(p, 'viewer', 'write')


def test_editor_reads_and_writes_but_does_not_delete():
    p = default_policy()
    assert evaluate(p, 'editor', 'read')
    assert evaluate(p, 'editor', 'write')
    assert not evaluate(p, 'editor', 'delete')


def test_admin_is_denied_delete_by_an_explicit_deny():
    p = default_policy()
    assert evaluate(p, 'admin', 'read')
    assert evaluate(p, 'admin', 'write')
    assert evaluate(p, 'admin', 'manage')
    # The broad allow grants everything; the explicit deny still wins.
    assert not evaluate(p, 'admin', 'delete')


def test_default_deny_for_an_unknown_role_or_action():
    p = default_policy()
    assert not evaluate(p, 'ghost', 'read')
    # A viewer has no wildcard, so an action no rule grants falls through to deny.
    assert not evaluate(p, 'viewer', 'launch-missiles')


def test_a_wildcard_matches_a_family_of_actions():
    p = [Statement('allow', ['reader'], ['read:*'])]
    assert evaluate(p, 'reader', 'read:docs')
    assert evaluate(p, 'reader', 'read:billing')
    assert not evaluate(p, 'reader', 'write:docs')
