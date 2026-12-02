export function pythonDiagnostic(details: string) {
  const exception = Array.from(details.matchAll(/^(SyntaxError|IndentationError|TabError|NameError|UnboundLocalError|ValueError|TypeError|IndexError|KeyError|ZeroDivisionError|EOFError)(?=:|\n|$)/gm)).at(-1)?.[1];
  switch (exception) {
    case 'SyntaxError': return 'Проверьте скобки, кавычки и двоеточие в указанной строке и строке перед ней.';
    case 'IndentationError':
    case 'TabError': return 'Проверьте отступы после if, for, while и def. Используйте одинаковое число пробелов на одном уровне.';
    case 'NameError':
    case 'UnboundLocalError': return 'Проверьте написание имени. Переменной нужно присвоить значение до того, как программа её прочитает.';
    case 'ValueError': return 'Проверьте формат данных. Например, int() ожидает целое число без дробной части.';
    case 'TypeError': return 'Проверьте типы значений. input() возвращает строку, даже если пользователь ввёл число.';
    case 'IndexError': return 'Проверьте границы списка или строки. Первый индекс равен нулю, последний — длине минус один.';
    case 'KeyError': return 'Проверьте, есть ли этот ключ в словаре и совпадает ли его написание.';
    case 'ZeroDivisionError': return 'Проверьте делитель. В Python нельзя делить на ноль или брать остаток при делении на ноль.';
    case 'EOFError': return 'Программа вызвала input(), когда ввод уже закончился. Проверьте количество строк во вкладке «Ввод».';
    default: return null;
  }
}
