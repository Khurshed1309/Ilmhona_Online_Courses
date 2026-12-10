const assert = require('node:assert/strict');

function validateFunctionName(name) {
  assert.ok(typeof name === 'string' && /^[A-Za-z][A-Za-z_0-9]{0,63}$/.test(name), 'Invalid Python exercise function name');
}

function validateResultFile(name) {
  assert.ok(typeof name === 'string' && /^[A-Za-z0-9][A-Za-z_0-9.-]{0,55}\.txt$/.test(name), 'Invalid result filename');
}

function functionExerciseCode(code, functionName, resultFile, serializeResult = false) {
  validateFunctionName(functionName);
  if (resultFile !== undefined) validateResultFile(resultFile);
  const source = Buffer.from(code, 'utf8').toString('hex');
  // The request is parsed as a call to the declared function. Each argument is
  // a literal or a member of the fixed builtin list. No expression is evaluated.
  return `
import ast
import builtins
import json
import operator
import sys

def exercise():
    source = builtins.bytes.fromhex("${source}").decode("utf-8")
    requests = ast.parse(sys.stdin.read().strip()).body
    if not requests or len(requests) > 128:
        raise ValueError("Expected between 1 and 128 calls")
    scope = {"__name__": "__main__"}
    display = builtins.print
    serialize = ${serializeResult ? 'True' : 'False'}
    builtins.exec(builtins.compile(source, "/main.py", "exec"), scope)
    target = scope["${functionName}"]
    result_file = ${resultFile ? JSON.stringify(resultFile) : 'None'}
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
    literal_bindings = {}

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
            if node.id in literal_bindings:
                return literal_bindings[node.id]
        if isinstance(node, ast.List):
            return [argument(item) for item in node.elts]
        if isinstance(node, ast.Tuple):
            return tuple(argument(item) for item in node.elts)
        if isinstance(node, ast.Dict) and all(key is not None for key in node.keys):
            return {argument(key): argument(value) for key, value in zip(node.keys,node.values)}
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

    def read_result(stmt):
        if result_file is None or len(stmt.items) != 1 or len(stmt.body) != 1:
            raise ValueError("Only the exercise result file can be shown")
        item = stmt.items[0]
        context = item.context_expr
        if (not isinstance(context, ast.Call) or not isinstance(context.func, ast.Name)
                or context.func.id != "open" or len(context.args) != 1 or context.keywords
                or ast.literal_eval(context.args[0]) != result_file or not isinstance(item.optional_vars, ast.Name)):
            raise ValueError("Invalid result file request")
        expr = stmt.body[0]
        if not isinstance(expr, ast.Expr) or not isinstance(expr.value, ast.Call):
            raise ValueError("Expected print of file contents")
        call = expr.value
        if not isinstance(call.func, ast.Name) or call.func.id != "print" or len(call.args) != 1 or call.keywords:
            raise ValueError("Expected print of file contents")
        reader = call.args[0]
        if (not isinstance(reader, ast.Call) or not isinstance(reader.func, ast.Attribute)
                or reader.func.attr != "read" or not isinstance(reader.func.value, ast.Name)
                or reader.func.value.id != item.optional_vars.id or reader.args or reader.keywords):
            raise ValueError("Expected print of file contents")
        with builtins.open(result_file, encoding="utf-8") as handle:
            display(handle.read())

    def perform(stmt):
        if isinstance(stmt, ast.FunctionDef):
            helpers[stmt.name] = helper_function(stmt)
        elif isinstance(stmt, ast.Assign) and len(stmt.targets) == 1 and isinstance(stmt.targets[0], ast.Name):
            if isinstance(stmt.value, ast.Call):
                results[stmt.targets[0].id] = invoke(stmt.value)
            else:
                literal_bindings[stmt.targets[0].id] = argument(stmt.value)
        elif isinstance(stmt, ast.With):
            read_result(stmt)
        elif isinstance(stmt, ast.Expr) and isinstance(stmt.value, ast.Call):
            call = stmt.value
            if isinstance(call.func, ast.Name) and call.func.id == "print":
                if len(call.args) != 1 or call.keywords:
                    raise ValueError("Expected print(function(...))")
                answer = invoke(call.args[0])
                display(json.dumps(answer, ensure_ascii=False) if serialize else answer)
            else:
                invoke(call)
        else:
            raise ValueError("Unsupported exercise call")

    budget = 128
    for stmt in requests:
        if not isinstance(stmt, ast.For):
            budget -= 1
            if budget < 0:
                raise ValueError("Exercise call limit exceeded")
            perform(stmt)
            continue
        iterator = stmt.iter
        if (isinstance(stmt.target, ast.Name) and isinstance(iterator, ast.Name)
                and iterator.id in literal_bindings and len(stmt.body) == 1
                and isinstance(stmt.body[0], ast.Expr) and not stmt.orelse):
            values = literal_bindings[iterator.id]
            if not isinstance(values, (list, tuple)) or len(values) > budget:
                raise ValueError("Exercise call limit exceeded")
            budget -= len(values)
            for value in values:
                literal_bindings[stmt.target.id] = value
                perform(stmt.body[0])
            continue
        if (not isinstance(stmt.target, ast.Name) or stmt.target.id != "_"
                or len(stmt.body) != 1 or stmt.orelse
                or not isinstance(stmt.body[0], ast.Expr)
                or not isinstance(iterator, ast.Call) or not isinstance(iterator.func, ast.Name)
                or iterator.func.id != "range" or iterator.keywords or len(iterator.args) != 1):
            raise ValueError("Expected a bounded range repetition")
        count = ast.literal_eval(iterator.args[0])
        if type(count) is not int or count < 1 or count > budget:
            raise ValueError("Exercise call limit exceeded")
        budget -= count
        for _ in range(count):
            perform(stmt.body[0])

exercise()
`;
}

module.exports = { functionExerciseCode, validateFunctionName, validateResultFile };

function validateExerciseVariables(names) {
  assert.ok(Array.isArray(names) && names.length > 0 && names.length <= 12 && new Set(names).size === names.length);
  names.forEach(validateFunctionName);
}

function starterDataExerciseCode(code, names, sampleAssignments) {
  validateExerciseVariables(names);
  const source = Buffer.from(code, 'utf8').toString('hex');
  const sample = Buffer.from(sampleAssignments ?? '', 'utf8').toString('hex');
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
program = ast.parse(bytes.fromhex("${source}").decode("utf-8"), filename="/main.py")
sample_source = bytes.fromhex("${sample}").decode("utf-8")
if sample_source:
    originals = {ast.dump(node, include_attributes=False) for node in ast.parse(sample_source).body}
    # Skip only exact starter assignments. The exercise supplies their actual values.
    program.body = [stmt for stmt in program.body if ast.dump(stmt, include_attributes=False) not in originals]
exec(compile(program, "/main.py", "exec"), values)
`;
}

module.exports.validateExerciseVariables = validateExerciseVariables;
module.exports.starterDataExerciseCode = starterDataExerciseCode;
