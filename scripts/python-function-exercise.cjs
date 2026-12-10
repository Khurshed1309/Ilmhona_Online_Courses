const assert = require('node:assert/strict');

function validateFunctionName(name) {
  assert.ok(typeof name === 'string' && /^[A-Za-z][A-Za-z_0-9]{0,63}$/.test(name), 'Invalid Python exercise function name');
}

function functionExerciseCode(code, functionName) {
  validateFunctionName(functionName);
  const source = Buffer.from(code, 'utf8').toString('hex');
  // The request is parsed as a call to the declared function. Each argument is
  // a literal or a member of the fixed builtin list. No expression is evaluated.
  return `
import ast
import builtins
import operator
import sys

def exercise():
    source = builtins.bytes.fromhex("${source}").decode("utf-8")
    requests = ast.parse(sys.stdin.read().strip()).body
    if not requests or len(requests) > 128:
        raise ValueError("Expected between 1 and 128 calls")
    scope = {"__name__": "__main__"}
    display = builtins.print
    builtins.exec(builtins.compile(source, "/main.py", "exec"), scope)
    target = scope["${functionName}"]
    allowed_builtins = {
        "abs": abs, "bool": bool, "float": float, "int": int, "len": len,
        "list": list, "max": max, "min": min, "round": round, "sorted": sorted,
        "str": str, "sum": sum, "tuple": tuple,
    }
    binary = {
        ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul,
        ast.Div: operator.truediv, ast.FloorDiv: operator.floordiv, ast.Mod: operator.mod,
        ast.Pow: operator.pow,
    }
    helpers = {}
    results = {}

    def helper_value(node, arguments):
        if isinstance(node, ast.Name) and node.id in arguments:
            return arguments[node.id]
        if isinstance(node, ast.BinOp) and type(node.op) in binary:
            left = helper_value(node.left, arguments)
            right = helper_value(node.right, arguments)
            if isinstance(node.op, ast.Pow) and (type(right) is not int or abs(right) > 128):
                raise ValueError("Helper exponent exceeds supported range")
            return binary[type(node.op)](left, right)
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id == "str" and len(node.args) == 1 and not node.keywords:
            return str(helper_value(node.args[0], arguments))
        return ast.literal_eval(node)

    def helper_function(node):
        if len(node.body) != 1 or not isinstance(node.body[0], ast.Return):
            raise ValueError("Helper must consist of one return expression")
        args = node.args
        if node.decorator_list or args.vararg or args.kwarg or args.defaults or args.kwonlyargs or args.posonlyargs:
            raise ValueError("Unsupported helper signature")
        names = [arg.arg for arg in args.args]
        expression = node.body[0].value
        def call(*values, **named):
            positional = dict(zip(names, values))
            if len(values) > len(names) or positional.keys() & named.keys():
                raise TypeError("Invalid helper arguments")
            bound = {**positional, **named}
            if bound.keys() != set(names):
                raise TypeError("Wrong helper argument names")
            return helper_value(expression, bound)
        return call

    def argument(node):
        if isinstance(node, ast.Name):
            if node.id in allowed_builtins:
                return allowed_builtins[node.id]
            if node.id in helpers:
                return helpers[node.id]
        return ast.literal_eval(node)

    def invoke(node):
        if not isinstance(node, ast.Call) or any(key.arg is None for key in node.keywords):
            raise ValueError("Use a function call with literal arguments")
        if isinstance(node.func, ast.Call):
            fn = invoke(node.func)
        elif isinstance(node.func, ast.Name) and node.func.id == "${functionName}":
            fn = target
        elif isinstance(node.func, ast.Name) and node.func.id in results:
            fn = results[node.func.id]
        else:
            raise ValueError("Expected a call to ${functionName}")
        return fn(*[argument(arg) for arg in node.args],
                  **{key.arg: argument(key.value) for key in node.keywords})

    for stmt in requests:
        if isinstance(stmt, ast.FunctionDef):
            helpers[stmt.name] = helper_function(stmt)
        elif isinstance(stmt, ast.Assign) and len(stmt.targets) == 1 and isinstance(stmt.targets[0], ast.Name):
            results[stmt.targets[0].id] = invoke(stmt.value)
        elif isinstance(stmt, ast.Expr) and isinstance(stmt.value, ast.Call):
            call = stmt.value
            if isinstance(call.func, ast.Name) and call.func.id == "print":
                if len(call.args) != 1 or call.keywords:
                    raise ValueError("Expected print(function(...))")
                display(invoke(call.args[0]))
            else:
                invoke(call)
        else:
            raise ValueError("Unsupported exercise call")

exercise()
`;
}

module.exports = { functionExerciseCode, validateFunctionName };

function validateExerciseVariables(names) {
  assert.ok(Array.isArray(names) && names.length > 0 && names.length <= 12 && new Set(names).size === names.length);
  names.forEach(validateFunctionName);
}

function starterDataExerciseCode(code, names) {
  validateExerciseVariables(names);
  const source = Buffer.from(code, 'utf8').toString('hex');
  // The course supplies data assignments, parsed as literals in the guest.
  return `
import ast
import sys

allowed = set(${JSON.stringify(names)})
values = {"__name__": "__main__"}
for statement in ast.parse(sys.stdin.read().strip()).body:
    if not isinstance(statement, ast.Assign) or len(statement.targets) != 1 or not isinstance(statement.targets[0], ast.Name):
        raise ValueError("Expected an assignment with literal data")
    name = statement.targets[0].id
    if name not in allowed:
        raise ValueError("Unknown or duplicated exercise variable")
    values[name] = ast.literal_eval(statement.value)
    allowed.remove(name)
if allowed:
    raise ValueError("Missing exercise variables")
exec(compile(bytes.fromhex("${source}").decode("utf-8"), "/main.py", "exec"), values)
`;
}

module.exports.validateExerciseVariables = validateExerciseVariables;
module.exports.starterDataExerciseCode = starterDataExerciseCode;
