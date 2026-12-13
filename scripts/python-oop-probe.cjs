// Runs entirely inside the existing Python WASI sandbox. The private input is
// a sequence of class operations; the expected results stay on the server.
function oopProbeCode(source) {
  const encoded = Buffer.from(source, 'utf8').toString('hex');
  return `
import json, sys
ops = json.loads(sys.stdin.read())
scope = {"__name__": "exercise"}
exec(compile(bytes.fromhex("${encoded}").decode(), "/main.py", "exec"), scope)
obj = None
for op, *args in ops:
    if op == "new":
        cls = scope[args[0]]
        if not isinstance(cls, type):
            raise TypeError("Expected a class")
        obj = cls(*args[1])
    elif op == "subclass":
        print(issubclass(scope[args[0]], scope[args[1]]))
    elif op == "abstract":
        print(sorted(getattr(scope[args[0]], "__abstractmethods__", [])))
    elif op == "methodtype":
        import inspect
        print(type(inspect.getattr_static(scope[args[0]], args[1])).__name__)
    elif op == "setclass":
        setattr(type(obj), args[0], args[1])
    elif op == "withobj":
        scope[args[0]](obj)
    elif op == "function":
        scope[args[0]](*args[1])
    elif op == "ret" or op == "call":
        result = getattr(obj, args[0])(*args[1])
        if op == "ret":
            print(result)
    elif op == "classattr":
        print(getattr(type(obj), args[0]))
    elif op == "attr":
        print(getattr(obj, args[0]))
    elif op == "set":
        setattr(obj, args[0], args[1])
    elif op == "builtin":
        print({"str": str, "repr": repr, "len": len, "bool": bool}[args[0]](obj))
    else:
        raise ValueError("Unknown class operation")
`;
}
module.exports = { oopProbeCode };
