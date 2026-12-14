"""Print the policy decisions for a few roles, so default deny and the explicit deny
are visible as a table and not a paragraph."""

from rbac import default_policy, evaluate

ACTIONS = ['read', 'write', 'delete', 'manage']
ROLES = ['viewer', 'editor', 'admin']


def main() -> None:
    p = default_policy()
    header = 'role'.ljust(8) + ''.join(a.rjust(9) for a in ACTIONS)
    print(header)
    for role in ROLES:
        row = role.ljust(8) + ''.join(
            ('allow' if evaluate(p, role, a) else 'deny').rjust(9) for a in ACTIONS
        )
        print(row)
    print('\nadmin is granted every action, then denied delete, and the deny wins.')


if __name__ == '__main__':
    main()
