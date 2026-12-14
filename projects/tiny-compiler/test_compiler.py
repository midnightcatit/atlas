"""Tests for the tiny compiler starter.

These cover the parts the skeleton already does: lexing and parsing a
well-formed program. They will keep passing once you add the bytecode, the
compiler, and the VM.

Guide: /build/tiny-compiler, "What to check".
Run: python3 -m unittest -v   (or: python3 test_compiler.py)
"""

import unittest

from compiler import Binary, Number, Parser, Unary, lex


class TestLexer(unittest.TestCase):
    def test_well_formed_input(self):
        kinds = [t.kind for t in lex("print 1 + 2 * 3;")]
        self.assertEqual(kinds, ["print", "number", "+", "number", "*", "number", ";", "eof"])

    def test_multi_digit_number_and_leading_whitespace(self):
        tokens = lex("   42;")
        self.assertEqual(tokens[0].kind, "number")
        self.assertEqual(tokens[0].value, 42)

    def test_unknown_word_errors(self):
        with self.assertRaises(SyntaxError):
            lex("printer;")

    def test_unknown_character_errors(self):
        with self.assertRaises(SyntaxError):
            lex("print 1 $ 2;")


class TestParser(unittest.TestCase):
    def test_parses_a_well_formed_print_statement(self):
        statements = Parser(lex("print 1 + 2;")).parse_program()
        self.assertEqual(len(statements), 1)
        kind, expr = statements[0]
        self.assertEqual(kind, "print")
        self.assertIsInstance(expr, Binary)
        self.assertEqual(expr.op, "+")
        self.assertIsInstance(expr.left, Number)
        self.assertIsInstance(expr.right, Number)

    def test_precedence_binds_the_tree(self):
        # 1 + 2 * 3 parses as 1 + (2 * 3), so the multiply is on the right.
        ((_kind, expr),) = Parser(lex("print 1 + 2 * 3;")).parse_program()
        self.assertEqual(expr.op, "+")
        self.assertIsInstance(expr.right, Binary)
        self.assertEqual(expr.right.op, "*")

    def test_parentheses_regroup(self):
        ((_kind, expr),) = Parser(lex("print (1 + 2) * 3;")).parse_program()
        self.assertEqual(expr.op, "*")
        self.assertIsInstance(expr.left, Binary)

    def test_unary_minus(self):
        ((_kind, expr),) = Parser(lex("print -(1 + 2);")).parse_program()
        self.assertIsInstance(expr, Unary)

    def test_missing_semicolon_errors(self):
        with self.assertRaises(SyntaxError):
            Parser(lex("print 1")).parse_program()


if __name__ == "__main__":
    unittest.main()
