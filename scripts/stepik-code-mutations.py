"""Emit representative beginner mistakes in Ilmhona reference programs as JSON.

Only reference programs are parsed here. The verifier executes all variants in
the same Python WASI runtime used by Ilmhona.
"""
import ast
import copy
import json
import sys


def edits(node):
    if isinstance(node, ast.BinOp):
        replacements = {ast.Add: ast.Sub, ast.Sub: ast.Add, ast.Mult: ast.Add,
                        ast.Mod: ast.FloorDiv, ast.FloorDiv: ast.Div, ast.Pow: ast.Mult}
        replacement = replacements.get(type(node.op))
        if replacement:
            yield 'arithmetic', 'op', replacement()
    if isinstance(node, ast.Compare):
        replacements = {ast.Lt: ast.LtE, ast.Gt: ast.GtE, ast.LtE: ast.Lt,
                        ast.GtE: ast.Gt, ast.Eq: ast.NotEq, ast.NotEq: ast.Eq}
        for index, operator in enumerate(node.ops):
            replacement = replacements.get(type(operator))
            if replacement:
                operators = node.ops.copy()
                operators[index] = replacement()
                yield 'comparison', 'ops', operators
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id == 'range' and node.args:
        index = min(1, len(node.args) - 1)
        arguments = node.args.copy()
        arguments[index] = ast.BinOp(left=node.args[index], op=ast.Sub(), right=ast.Constant(1))
        yield 'range-end', 'args', arguments
    if isinstance(node, ast.Subscript) and isinstance(node.slice, ast.Constant) and type(node.slice.value) is int:
        yield 'index', 'slice', ast.Constant(node.slice.value + 1)
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute):
        replacements = {'lower': 'upper', 'upper': 'lower', 'strip': 'lstrip',
                        'startswith': 'endswith', 'endswith': 'startswith'}
        replacement = replacements.get(node.func.attr)
        if replacement:
            yield 'string-method', 'func', ast.Attribute(value=node.func.value, attr=replacement, ctx=ast.Load())


def candidates(source):
    tree = ast.parse(source)
    result = {}
    for index, node in enumerate(ast.walk(tree)):
        for category, attribute, value in edits(node):
            if category in result:
                continue
            modified = copy.deepcopy(tree)
            target = list(ast.walk(modified))[index]
            setattr(target, attribute, value)
            result[category] = ast.unparse(ast.fix_missing_locations(modified)) + '\n'
    return result


source = json.load(sys.stdin)
json.dump({step_id: candidates(code) for step_id, code in source.items()}, sys.stdout)
