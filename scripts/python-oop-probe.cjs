// Runs entirely inside the existing Python WASI sandbox. The private input is
// a sequence of class operations; the expected results stay on the server.
function oopProbeCode(source) {
  const encoded = Buffer.from(source, 'utf8').toString('hex');
  return `
import io, json, sys
ops = json.loads(sys.stdin.read())
scope = {"__name__": "exercise"}
program = compile(bytes.fromhex("${encoded}").decode(), "/main.py", "exec")
exec(program, scope)
obj = None
objects = {}
def resolve(value):
    if isinstance(value, dict) and set(value) == {"ref"}:
        return objects[value["ref"]]
    return value
for op, *args in ops:
    if op == "demo":
        sys.stdin = io.StringIO(args[0])
        exec(program, {"__name__": "__main__"})
    elif op == "error":
        try:
            if args[0] == "read":
                getattr(obj, args[1])
            elif args[0] == "set":
                setattr(obj, args[1], args[2])
            elif args[0] == "new":
                scope[args[1]](*args[2])
            elif args[0] == "call":
                getattr(obj, args[1])(*args[2])
            elif args[0] == "function":
                scope[args[1]](*args[2])
            else:
                raise ValueError("Invalid error check")
        except (ValueError, TypeError, AttributeError, PermissionError, RuntimeError) as exc:
            print(type(exc).__name__)
        else:
            print("no exception")
    elif op == "new":
        cls = scope[args[0]]
        if not isinstance(cls, type):
            raise TypeError("Expected a class")
        obj = cls(*map(resolve, args[1]))
    elif op == "save":
        objects[args[0]] = obj
    elif op == "use":
        obj = objects[args[0]]
    elif op == "follow":
        obj = getattr(obj, args[0])(*map(resolve,args[1]))
    elif op == "typename":
        print(type(obj).__name__)
    elif op == "class_call":
        value = getattr(scope[args[0]],args[1])(*map(resolve,args[2]))
        if value is not None:
            print(value)
    elif op == "class_list":
        print([v.__name__ for v in getattr(scope[args[0]],args[1])(*args[2])])
    elif op == "meta":
        print(type(scope[args[0]]).__name__)
    elif op == "dynamic":
        name, meta, attributes = args
        builtin_types = {"int":int, "str":str, "float":float}
        fields = {k:(builtin_types[v["type"]] if isinstance(v,dict) and set(v)=={"type"} else v) for k,v in attributes.items()}
        try:
            scope[name] = scope[meta](name, (), fields)
            print("created")
        except (TypeError, ValueError) as exc:
            print(type(exc).__name__)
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
    elif op == "result":
        print(scope[args[0]](*args[1], **(args[2] if len(args) > 2 else {})))
    elif op == "function":
        scope[args[0]](*args[1])
    elif op == "ret" or op == "call":
        result = getattr(obj, args[0])(*map(resolve,args[1]))
        if op == "ret":
            print(result)
    elif op == "descriptor_call":
        import inspect
        descriptor = inspect.getattr_static(scope[args[0]],args[1])
        getattr(descriptor,args[2])(*args[3])
    elif op == "classattr":
        print(getattr(type(obj), args[0]))
    elif op == "attr":
        print(getattr(obj, args[0]))
    elif op == "del":
        delattr(obj,args[0])
    elif op == "set":
        setattr(obj, args[0], args[1])
    elif op == "builtin":
        print({"str": str, "repr": repr, "len": len, "bool": bool}[args[0]](obj))
    else:
        raise ValueError("Unknown class operation")
`;
}
module.exports = { oopProbeCode };
