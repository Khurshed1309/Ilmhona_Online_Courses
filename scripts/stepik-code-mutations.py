"""Emit representative beginner mistakes in Ilmhona reference programs as JSON.

Only reference programs are parsed here. The verifier executes all variants in
the same Python WASI runtime used by Ilmhona.
"""
import ast
import copy
import hashlib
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


def render(tree):
    return ast.unparse(ast.fix_missing_locations(tree)) + '\n'


def alternative(source):
    tree = ast.parse(source)
    for node in ast.walk(tree):
        if isinstance(node, (ast.If, ast.IfExp)) and node.orelse:
            node.test = ast.UnaryOp(op=ast.Not(), operand=node.test)
            node.body, node.orelse = node.orelse, node.body
            return render(tree), 'inverted-branches'
        if (isinstance(node, ast.Call) and isinstance(node.func, ast.Name)
                and node.func.id == 'print' and node.args):
            node.args = [ast.Starred(value=ast.Tuple(elts=node.args, ctx=ast.Load()), ctx=ast.Load())]
            return render(tree), 'unpacked-output'
    for index, statement in enumerate(tree.body):
        if not isinstance(statement, (ast.ImportFrom, ast.Import, ast.Expr)):
            tree.body[index] = ast.If(test=ast.Constant(value=True), body=[statement], orelse=[])
            return render(tree), 'explicit-block'
    # Keep the module docstring, imports and any global bindings intact.
    tree.body.append(ast.Pass())
    return render(tree), 'explicit-pass'


def mutant(tree):
    code = render(tree)
    normalized = ast.dump(ast.parse(code), include_attributes=False)
    return {'code': code, 'key': hashlib.sha256(normalized.encode()).hexdigest()}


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
            result[category] = mutant(modified)
    return result


source = json.load(sys.stdin)
json.dump({
    step_id: {'mutations': candidates(code), 'alternative': alternative(code)}
    for step_id, code in source.items()
}, sys.stdout)
