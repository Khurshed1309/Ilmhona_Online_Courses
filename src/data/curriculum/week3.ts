import { LessonData } from './types';

export const week3Lessons: LessonData[] = [
  // --- УРОК 7 ---
  {
    lessonNum: 7,
    weekIndex: 2,
    title: 'Урок 7. Логические выражения и операторы сравнения',
    shortDesc: 'Операторы ==, !=, <, >, <=, >=. Приоритет операций, булева логика и таблицы истинности.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Что такое предикат и логическое выражение в программировании.',
        'Все 6 операторов сравнения: ==, !=, <, >, <=, >=.',
        'Разницу между оператором присваивания (=) и оператором равенства (==).',
        'Как компилятор вычисляет сложные логические выражения.',
      ],
      skills: [
        'Составление предикатов проверки диапазонов чисел.',
        'Сравнение чисел, символов char и строк std::string.',
        'Устранение критической ошибки с подменой == на =.',
      ],
      competencies: [
        'Понимание дискретной логики и бинарных предикатов.',
        'База для построения разветвленных алгоритмов.',
      ],
    },
    theorySections: [
      {
        id: 'sec-7-predicates',
        title: '1. Логические выражения и результат их вычисления',
        content: `**Логическое выражение** — это выражение, результатом вычисления которого является булево значение: **\`true\` (1)** или **\`false\` (0)**.

В C++ любое ненулевое число трактуется как истина (\`true\`), а число \`0\` — как ложь (\`false\`).

Например:
- \`5 > 3\` вычисляется в \`true\` (1).
- \`10 == 20\` вычисляется в \`false\` (0).`,
      },
      {
        id: 'sec-7-comparison-operators',
        title: '2. Шесть операторов сравнения в C++',
        content: `В C++ определены 6 операторов сравнения:
1. \`==\` — **Равно** (проверяет совпадение значений).
2. \`!=\` — **Не равно** (истинно, если значения различаются).
3. \`<\` — **Меньше**.
4. \`>\` — **Больше**.
5. \`<=\` — **Меньше или равно**.
6. \`>=\` — **Больше или равно**.

Сравнение символов \`char\` происходит по их кодам в таблице ASCII: например, выражение \`'a' > 'A'\` истинно, так как 97 > 65.`,
      },
      {
        id: 'sec-7-assign-vs-equal',
        title: '3. Самая коварная ошибка новичков: = против ==',
        content: `Запомните навсегда:
- \`=\` — **ОПЕРАТОР ПРИСВАИВАНИЯ** (запись значения в ячейку памяти).
- \`==\` — **ОПЕРАТОР СРАВНЕНИЯ** (проверка равенства без изменения данных).

Если написать \`x = 5\`, то переменной \`x\` присвоится 5, и результат выражения будет 5 (что означает \`true\`!). Компилятор не всегда выдает ошибку на такое, но логика программы сломается. Всегда используйте двойное равно \`==\` для проверки!`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Использование одиночного знака = для сравнения',
        badCode: `bool isEqual = (a = b); // ОШИБКА: a примет значение b!`,
        goodCode: `bool isEqual = (a == b); // ПРАВИЛЬНО: сравниваем a и b`,
        explanation: 'Одиночное равно — это перезапись данных. Двойное == — проверка на равенство.',
      },
      {
        title: 'Математическая запись двойного неравенства 10 < x < 20',
        badCode: `bool inRange = (10 < x < 20); // ОШИБКА: вычисляется слева направо!`,
        goodCode: `bool inRange = (x > 10 && x < 20); // ПРАВИЛЬНО: через логическое И`,
        explanation: 'В C++ выражение (10 < x < 20) сначала вычислит (10 < x), даст 1 или 0, а затем сравнит 1 или 0 с 20. Это всегда будет true!',
      },
    ],
    teacherTips: [
      'Для безопасного сравнения переменной с константой профессионалы иногда используют "Йода-стиль": if (5 == x). Если вы случайно напишете if (5 = x), компилятор сразу выдаст ошибку!',
      'Сравнивайте вещественные числа double с осторожностью из-за погрешностей округления двоичной дроби.',
    ],
    examples: [
      {
        id: 'ex-7-1',
        title: 'Пример 1. Сравнение двух введенных чисел',
        description: 'Программа считывает два числа и выводит результаты всех проверок.',
        code: `#include <iostream>

int main() {
    int a, b;
    std::cin >> a >> b;

    std::cout << std::boolalpha;
    std::cout << a << " == " << b << " : " << (a == b) << std::endl;
    std::cout << a << " != " << b << " : " << (a != b) << std::endl;
    std::cout << a << " > " << b << " : " << (a > b) << std::endl;
    std::cout << a << " < " << b << " : " << (a < b) << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'std::boolalpha', explanation: 'Переключает вывод логических значений на true / false.' },
          { line: '(a == b)', explanation: 'Скобки вокруг выражения обязательны, так как оператор << имеет более высокий приоритет, чем ==.' },
        ],
        output: '10 == 20 : false\n10 != 20 : true\n10 > 20 : false\n10 < 20 : true',
        whyItWorks: 'Каждый оператор сравнения возвращает строго булево значение true или false.',
      },
      {
        id: 'ex-7-2',
        title: 'Пример 2. Проверка на положительность и четность через bool',
        description: 'Сохранение результатов проверок в булевы флаги.',
        code: `#include <iostream>

int main() {
    int x;
    std::cin >> x;

    bool isPositive = (x > 0);
    bool isEven = (x % 2 == 0);

    std::cout << std::boolalpha;
    std::cout << "Число положительное: " << isPositive << std::endl;
    std::cout << "Число четное: " << isEven << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'bool isEven = (x % 2 == 0);', explanation: 'Если остаток от деления на 2 равен нулю, число четное.' },
        ],
        output: 'Число положительное: true\nЧисло четное: true',
        whyItWorks: 'Предикат x % 2 == 0 формирует логический ответ на вопрос о четности.',
      },
      {
        id: 'ex-7-3',
        title: 'Пример 3. Сравнение символов по таблице ASCII',
        description: 'Определение порядка следования символов в алфавите.',
        code: `#include <iostream>

int main() {
    char c1 = 'B', c2 = 'H';

    std::cout << std::boolalpha;
    std::cout << "Код 'B': " << int(c1) << ", Код 'H': " << int(c2) << std::endl;
    std::cout << "'B' идет раньше 'H': " << (c1 < c2) << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: '(c1 < c2)', explanation: 'Сравниваются ASCII-коды: 66 < 72, поэтому результат true.' },
        ],
        output: `Код 'B': 66, Код 'H': 72\n'B' идет раньше 'H': true`,
        whyItWorks: 'Символы в C++ упорядочены согласно их позициям в кодовой таблице.',
      },
      {
        id: 'ex-7-4',
        title: 'Пример 4. Сравнение строк std::string (лексикографический порядок)',
        description: 'Сравнение строк работает по принципу словарного (алфавитного) порядка.',
        code: `#include <iostream>
#include <string>

int main() {
    std::string word1 = "apple";
    std::string word2 = "banana";

    std::cout << std::boolalpha;
    std::cout << "Слово apple < banana в словаре: " << (word1 < word2) << std::endl;
    std::cout << "Слова равны: " << (word1 == word2) << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'word1 < word2', explanation: 'Посимвольное сравнение кодов первых различающихся букв: \'a\' < \'b\'.' },
        ],
        output: 'Слово apple < banana в словаре: true\nСлова равны: false',
        whyItWorks: 'Строки сравниваются посимвольно слева направо в лексикографическом порядке.',
      },
      {
        id: 'ex-7-5',
        title: 'Пример 5. Проверка делимости числа нацело',
        description: 'Проверка, делится ли число на 5 без остатка.',
        code: `#include <iostream>

int main() {
    int n;
    std::cin >> n;

    bool dividesByFive = (n % 5 == 0);

    std::cout << "Делится на 5: " << (dividesByFive ? "ДА" : "НЕТ") << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'n % 5 == 0', explanation: 'Равенство остатка нулю означает делимость нацело.' },
          { line: 'dividesByFive ? "ДА" : "НЕТ"', explanation: 'Тернарный оператор выбора ответа.' },
        ],
        output: 'Делится на 5: ДА',
        whyItWorks: 'Остаток 0 однозначно свидетельствует о кратности делителя.',
      },
    ],
    practiceTasks: [
      {
        id: 't-7-1',
        difficulty: 'EASY',
        title: 'Задача 7.1: Проверка равенства двух чисел',
        description: 'Считайте два целых числа `a` и `b`. Выведите `1`, если числа равны, и `0`, если нет.',
        inputFormat: 'Два целых числа через пробел.',
        outputFormat: '`1` или `0`.',
        sampleCases: [{ input: '5 5', output: '1' }, { input: '4 8', output: '0' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int a, b;\n    std::cin >> a >> b;\n    // Выведите (a == b)\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n\nint main() {\n    int a, b;\n    std::cin >> a >> b;\n    std::cout << (a == b) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '5 5', expectedOutput: '1', isHidden: false },
          { input: '4 8', expectedOutput: '0', isHidden: false },
        ],
      },
      {
        id: 't-7-2',
        difficulty: 'EASY',
        title: 'Задача 7.2: Проверка на строгое превосходство',
        description: 'Считайте два числа: `X` (балл студента) и `Y` (проходной балл). Выведите `true`, если балл студента строго выше проходного, и `false` иначе (используйте boolalpha).',
        inputFormat: 'Два числа X и Y.',
        outputFormat: '`true` или `false`.',
        sampleCases: [{ input: '85 70', output: 'true' }, { input: '60 60', output: 'false' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int x, y;\n    std::cin >> x >> y;\n    std::cout << std::boolalpha << (x > y) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '85 70', expectedOutput: 'true', isHidden: false },
          { input: '60 60', expectedOutput: 'false', isHidden: false },
        ],
      },
      {
        id: 't-7-3',
        difficulty: 'EASY',
        title: 'Задача 7.3: Проверка на отрицательность числа',
        description: 'Считайте целое число. Выведите `1`, если число строго меньше 0, и `0` иначе.',
        inputFormat: 'Одно целое число.',
        outputFormat: '`1` или `0`.',
        sampleCases: [{ input: '-15', output: '1' }, { input: '0', output: '0' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    std::cout << (n < 0) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '-15', expectedOutput: '1', isHidden: false },
          { input: '0', expectedOutput: '0', isHidden: false },
          { input: '42', expectedOutput: '0', isHidden: true },
        ],
      },
      {
        id: 't-7-4',
        difficulty: 'MEDIUM',
        title: 'Задача 7.4: Оканчивается ли число на 7',
        description: 'Дано положительное число. Проверьте, оканчивается ли оно на цифру 7. Выведите `1` (если оканчивается на 7) или `0`.',
        inputFormat: 'Натуральное число.',
        outputFormat: '`1` или `0`.',
        sampleCases: [{ input: '147', output: '1' }, { input: '250', output: '0' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    // Проверьте n % 10 == 7\n    return 0;\n}`,
        testCases: [
          { input: '147', expectedOutput: '1', isHidden: false },
          { input: '250', expectedOutput: '0', isHidden: false },
          { input: '7', expectedOutput: '1', isHidden: true },
        ],
      },
      {
        id: 't-7-5',
        difficulty: 'MEDIUM',
        title: 'Задача 7.5: Является ли символ латинской заглавной буквой A-Z',
        description: 'Считайте символ `char c`. Проверьте, что его ASCII-код находится в пределах от \'A\' до \'Z\'. Выведите `1` или `0`.',
        inputFormat: 'Один символ.',
        outputFormat: '`1` или `0`.',
        sampleCases: [{ input: 'G', output: '1' }, { input: 'm', output: '0' }],
        starterCode: `#include <iostream>\n\nint main() {\n    char c;\n    std::cin >> c;\n    std::cout << (c >= 'A' && c <= 'Z') << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'G', expectedOutput: '1', isHidden: false },
          { input: 'm', expectedOutput: '0', isHidden: false },
          { input: 'Z', expectedOutput: '1', isHidden: true },
        ],
      },
      {
        id: 't-7-6',
        difficulty: 'MEDIUM',
        title: 'Задача 7.6: Совпадение первой и последней цифры трехзначного числа',
        description: 'Дано трехзначное число. Выведите `1`, если первая цифра равна последней (число-симметрично относительно центра, например 121), и `0` иначе.',
        inputFormat: 'Трехзначное число.',
        outputFormat: '`1` или `0`.',
        sampleCases: [{ input: '747', output: '1' }, { input: '123', output: '0' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    // Сотни: n / 100, Единицы: n % 10\n    return 0;\n}`,
        testCases: [
          { input: '747', expectedOutput: '1', isHidden: false },
          { input: '123', expectedOutput: '0', isHidden: false },
        ],
      },
      {
        id: 't-7-7',
        difficulty: 'HARD',
        title: 'Задача 7.7: Проверка кратности обоим числам (3 и 5)',
        description: 'Дано натуральное число. Выведите `1`, если число делится без остатка и на 3, и на 5 одновременно (то есть делится на 15), и `0` иначе.',
        inputFormat: 'Одно число.',
        outputFormat: '`1` или `0`.',
        sampleCases: [{ input: '30', output: '1' }, { input: '9', output: '0' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    std::cout << (n % 15 == 0) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '30', expectedOutput: '1', isHidden: false },
          { input: '9', expectedOutput: '0', isHidden: false },
          { input: '45', expectedOutput: '1', isHidden: true },
        ],
      },
      {
        id: 't-7-8',
        difficulty: 'HARD',
        title: 'Задача 7.8: Существование треугольника по неравенству треугольника',
        description: 'Даны три стороны треугольника: `a, b, c`. Треугольник существует, только если сумма любых двух сторон строго больше третьей: `a+b>c`, `a+c>b`, `b+c>a`. Выведите `1`, если треугольник существует, и `0`, если нет.',
        inputFormat: 'Три натуральных числа.',
        outputFormat: '`1` или `0`.',
        sampleCases: [{ input: '3 4 5', output: '1' }, { input: '1 2 10', output: '0' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int a, b, c;\n    std::cin >> a >> b >> c;\n    bool exists = (a + b > c) && (a + c > b) && (b + c > a);\n    std::cout << exists << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '3 4 5', expectedOutput: '1', isHidden: false },
          { input: '1 2 10', expectedOutput: '0', isHidden: false },
        ],
      },
    ],
    quiz: [
      {
        question: 'Какой оператор в C++ проверяет равенство двух значений?',
        options: ['== (два знака равно)', '= (один знак равно)', '===', ':='],
        correctIndex: 0,
        explanation: 'В C++ проверка на равенство обозначается знаком ==. Одиночный знак = является оператором присваивания.',
      },
      {
        question: 'Чему равно логическое выражение: (10 != 10)?',
        options: ['false (0)', 'true (1)', '10', 'Ошибке компиляции'],
        correctIndex: 0,
        explanation: 'Оператор != означает "не равно". Так как 10 равно 10, утверждение "10 не равно 10" ложно (false).',
      },
      {
        question: 'Как трактуется целое число 42, если передать его в логический контекст (bool)?',
        options: ['true (любое ненулевое число считается истиной)', 'false', 'Ошибкой переполнения', 'Неопределенностью'],
        correctIndex: 0,
        explanation: 'В языке C++ ноль (0) считается false, а любое другое ненулевое значение считается true.',
      },
      {
        question: 'Какой результат даст сравнение двух символов: (\'a\' < \'b\')?',
        options: ['true (код \'a\' равен 97, код \'b\' равен 98)', 'false', 'Символы нельзя сравнивать', 'Случайное число'],
        correctIndex: 0,
        explanation: 'Символы типа char сравниваются по их числовым кодам ASCII: 97 < 98 истинно.',
      },
      {
        question: 'Почему выражение std::cout << a == b; вызовет ошибку компиляции?',
        options: [
          'У оператора << приоритет выше, чем у ==, поэтому нужны скобки: (a == b)',
          'В C++ нельзя выводить результаты сравнения',
          'Переменные a и b должны быть строками',
          'Сравнение работает только внутри if',
        ],
        correctIndex: 0,
        explanation: 'Из-за приоритетов компилятор пытается выполнить (cout << a), а затем сравнить поток с b. Скобки обязательны: cout << (a == b);.',
      },
      {
        question: 'Какое из выражений проверяет, что число x четное?',
        options: ['x % 2 == 0', 'x / 2 == 0', 'x % 2 != 0', 'x == 2'],
        correctIndex: 0,
        explanation: 'Четное число делится на 2 без остатка, то есть x % 2 равно 0.',
      },
      {
        question: 'Что произойдет при вычислении: int x = 5; bool res = (x = 0);?',
        options: [
          'x станет равен 0, а res получит значение false',
          'res получит значение true',
          'Компьютер выдаст предупреждение и исправит на ==',
          'Ошибка компиляции',
        ],
        correctIndex: 0,
        explanation: 'Одиночное равно присвоит x ноль, а так как результат присваивания 0, переменная res станет false.',
      },
      {
        question: 'Как правильно проверить, что число x лежит в диапазоне от 1 до 10 включительно?',
        options: ['x >= 1 && x <= 10', '1 <= x <= 10', 'x in 1..10', 'x >= 1 || x <= 10'],
        correctIndex: 0,
        explanation: 'Математическая цепочка 1 <= x <= 10 в C++ не работает. Требуется логическое И: (x >= 1 && x <= 10).',
      },
      {
        question: 'Что вернет сравнение двух строк: ("cat" < "dog")?',
        options: ['true (буква c идет в алфавите раньше d)', 'false', 'Сравнение строк запрещено', 'Длину строки dog'],
        correctIndex: 0,
        explanation: 'Строки std::string сравниваются в лексикографическом порядке: первый различающийся символ \'c\' < \'d\'.',
      },
      {
        question: 'Чему равен результат: bool flag = (5 >= 5);?',
        options: ['true', 'false', '5', '0'],
        correctIndex: 0,
        explanation: 'Оператор >= означает "больше или равно". 5 равно 5, условие выполняется (true).',
      },
    ],
    homework: [
      {
        title: 'ДЗ 7.1: Билет на аттракцион (проверка роста)',
        difficulty: 'Базовый',
        description: 'Минимальный рост для аттракциона 140 см. Пользователь вводит рост H. Выведите `1`, если посетитель допущен (H >= 140), и `0`, если нет.',
        inputFormat: 'Одно целое число H.',
        outputFormat: '`1` или `0`.',
        sample: '1',
      },
      {
        title: 'ДЗ 7.2: Счастливый четырехзначный номер',
        difficulty: 'Средний',
        description: 'Дано четырехзначное число (например 3856). Билет считается счастливым, если сумма первых двух цифр равна сумме последних двух. Выведите `1`, если билет счастливый, и `0` иначе.',
        inputFormat: 'Четырехзначное число.',
        outputFormat: '`1` или `0`.',
        sample: '1',
      },
      {
        title: 'ДЗ 7.3: Точка внутри единичного круга',
        difficulty: 'Повышенный',
        description: 'Даны вещественные координаты точки: `x` и `y`. Точка лежит внутри единичного круга с центром в (0,0), если `x*x + y*y <= 1.0`. Выведите `1` или `0`.',
        inputFormat: 'Два числа double: x и y.',
        outputFormat: '`1` или `0`.',
        sample: '1',
      },
    ],
    summary: {
      takeaways: [
        'Операторы сравнения (==, !=, <, >, <=, >=) возвращают значение типа bool (true или false).',
        'Никогда не путайте присваивание (=) со сравнением на равенство (==).',
        'В C++ любое число кроме 0 считается истиной (true), а 0 — ложью (false).',
        'Символы char сравниваются по кодам ASCII, а строки std::string — по словарному порядку.',
      ],
      keyConstructs: [
        { construct: '==', syntax: 'if (a == b)', description: 'Проверка на равенство' },
        { construct: '!=', syntax: 'if (a != b)', description: 'Проверка на неравенство' },
        { construct: '<= и >=', syntax: 'if (score >= 60)', description: 'Нестрогое сравнение' },
      ],
      skillsChecklist: [
        'Умею правильно формулировать условия с помощью операторов сравнения.',
        'Понимаю разницу между присваиванием и проверкой равенства.',
        'Умею проверять четность, делимость и диапазоны чисел.',
      ],
    },
  },

  // --- УРОК 8 ---
  {
    lessonNum: 8,
    weekIndex: 2,
    title: 'Урок 8. Ветвления: оператор if, ветка else и цепочка else if',
    shortDesc: 'Синтаксис if, фигурные скобки, ветвление else, множественные проверки else if. Вложенные условия.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Что такое ветвление алгоритма и зачем нужны развилки в коде.',
        'Синтаксис базового условного оператора if.',
        'Ветка else для обработки альтернативного сценария.',
        'Каскадные проверки else if для выбора одного из многих вариантов.',
        'Вложенные блоки if-else и правила парности фигурных скобок.',
      ],
      skills: [
        'Написание программ, способных принимать решения на основе введенных данных.',
        'Построение разветвленной логики для калькуляторов, классификаторов и систем авторизации.',
        'Правильное оформление фигурных скобок {} для предотвращения багов.',
      ],
      competencies: [
        'Формирование алгоритмического мышления с учетом всех возможных исходов программы.',
        'Умение декомпозировать сложные условия на простые ветви.',
      ],
    },
    theorySections: [
      {
        id: 'sec-8-if-basic',
        title: '1. Условный оператор if: синтаксис и принцип работы',
        content: `**Условный оператор \`if\`** позволяет программе выполнять определенный блок инструкций только тогда, когда заданное условие истинно (\`true\`).

Синтаксис:
\`\`\`cpp
if (условие) {
    // Код выполнится ТОЛЬКО если условие == true
}
\`\`\`
Если условие ложно (\`false\`), процессор просто пропускает блок внутри фигурных скобок и переходит к следующей строке.`,
      },
      {
        id: 'sec-8-else',
        title: '2. Полная развилка: конструкция if - else',
        content: `Когда требуется выполнить одно действие при успехе проверки, а другое — при неудаче, используется блок \`else\` (иначе):
\`\`\`cpp
if (score >= 60) {
    std::cout << "Экзамен сдан!\\n";
} else {
    std::cout << "Пересдача...\\n";
}
\`\`\`
Гарантируется, что ровно один из двух блоков будет выполнен.`,
      },
      {
        id: 'sec-8-else-if',
        title: '3. Множественный выбор: каскад else if',
        content: `Если вариантов больше двух (например, система школьных оценок от 2 до 5 или сигнал светофора), условия связываются в цепочку \`else if\`:
\`\`\`cpp
if (temperature < 0) {
    std::cout << "Мороз\\n";
} else if (temperature < 15) {
    std::cout << "Прохладно\\n";
} else if (temperature < 25) {
    std::cout << "Комфортно\\n";
} else {
    std::cout << "Жара!\\n";
}
\`\`\`
Проверки выполняются строго сверху вниз. Как только найдено первое истинное условие, его блок выполняется, а **все остальные \`else if\` и \`else\` пропускаются**.`,
      },
      {
        id: 'sec-8-curly-braces',
        title: '4. Важность фигурных скобок {}',
        content: `В C++ разрешено опускать фигурные скобки, если в блоке ровно одна инструкция:
\`\`\`cpp
if (x > 0) std::cout << "Положительное";
\`\`\`
⚠️ **Почему профессионалы ВСЕГДА ставят фигурные скобки**:
Если позже вы допишете вторую строчку, она выполнится **ВСЕГДА**, вне зависимости от условия! Это вызвало знаменитую уязвимость Apple *goto fail*. Всегда пишите фигурные скобки!`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Точка с запятой сразу после круглых скобок if',
        badCode: `if (x > 0); // ОШИБКА: пустая инструкция!\n{\n    std::cout << "Положительное";\n}`,
        goodCode: `if (x > 0) {\n    std::cout << "Положительное";\n}`,
        explanation: 'Точка с запятой сразу после if(условие); завершает условие пустым действием. Блок ниже выполнится всегда!',
      },
      {
        title: 'Несколько несвязанных if вместо else if',
        badCode: `if (x > 0) std::cout << "Плюс";\nif (x >= 0) std::cout << "Не минус"; // Выведет оба текста!`,
        goodCode: `if (x > 0) {\n    std::cout << "Плюс";\n} else if (x == 0) {\n    std::cout << "Ноль";\n}`,
        explanation: 'Несвязанные if проверяются независимо друг от друга, что часто приводит к повторному срабатыванию.',
      },
    ],
    teacherTips: [
      'Ставьте открывающую скобку { на той же строке через пробел от условия: if (x > 0) { — это стиль 1TBS / K&R, общепринятый в мире.',
      'Располагайте наиболее вероятные сценарии в первых ветках if для ускорения работы процессора (branch prediction).',
    ],
    examples: [
      {
        id: 'ex-8-1',
        title: 'Пример 1. Поиск максимума из двух чисел',
        description: 'Классическая задача определения наибольшего значения.',
        code: `#include <iostream>

int main() {
    int a, b;
    std::cin >> a >> b;

    if (a > b) {
        std::cout << "Большее число: " << a << std::endl;
    } else {
        std::cout << "Большее число: " << b << std::endl;
    }

    return 0;
}`,
        explanationLines: [
          { line: 'if (a > b)', explanation: 'Проверка условия. Если a больше b, идем в первую ветку.' },
          { line: 'else', explanation: 'Если a не больше b (меньше или равно), идем во вторую ветку.' },
        ],
        output: 'Большее число: 25',
        whyItWorks: 'Программа гарантированно выбирает один из двух альтернативных путей.',
      },
      {
        id: 'ex-8-2',
        title: 'Пример 2. Определение знака числа (положительное / ноль / отрицательное)',
        description: 'Каскадная проверка трех взаимно исключающих исходов.',
        code: `#include <iostream>

int main() {
    int number;
    std::cin >> number;

    if (number > 0) {
        std::cout << "Число положительное" << std::endl;
    } else if (number < 0) {
        std::cout << "Число отрицательное" << std::endl;
    } else {
        std::cout << "Это число ноль" << std::endl;
    }

    return 0;
}`,
        explanationLines: [
          { line: 'else if (number < 0)', explanation: 'Проверяется только в том случае, если первое условие (number > 0) оказалось ложным.' },
          { line: 'else', explanation: 'Срабатывает, если число и не больше, и не меньше нуля.' },
        ],
        output: 'Число положительное',
        whyItWorks: 'Каскад else if проверяет варианты строго по очереди до первого совпадения.',
      },
      {
        id: 'ex-8-3',
        title: 'Пример 3. Проверка пароля доступа',
        description: 'Сравнение введенной строки с секретным значением.',
        code: `#include <iostream>
#include <string>

int main() {
    std::string enteredPassword;
    std::cin >> enteredPassword;

    const std::string SECRET = "ilmhona2026";

    if (enteredPassword == SECRET) {
        std::cout << "✓ Доступ разрешен! Добро пожаловать." << std::endl;
    } else {
        std::cout << "✗ Неверный пароль. В доступе отказано." << std::endl;
    }

    return 0;
}`,
        explanationLines: [
          { line: 'enteredPassword == SECRET', explanation: 'Строки std::string корректно сравниваются оператором ==.' },
        ],
        output: '✓ Доступ разрешен! Добро пожаловать.',
        whyItWorks: 'Оператор == сравнивает содержимое строк символ за символом.',
      },
      {
        id: 'ex-8-4',
        title: 'Пример 4. Вложенные условия (Nested If)',
        description: 'Проверка возраста и наличия водительских прав для аренды машины.',
        code: `#include <iostream>

int main() {
    int age = 22;
    bool hasLicense = true;

    if (age >= 18) {
        if (hasLicense) {
            std::cout << "Вы можете взять автомобиль в аренду." << std::endl;
        } else {
            std::cout << "Возраст подходит, но требуются права!" << std::endl;
        }
    } else {
        std::cout << "Аренда доступна только с 18 лет." << std::endl;
    }

    return 0;
}`,
        explanationLines: [
          { line: 'if (age >= 18)', explanation: 'Внешнее условие: проверка совершеннолетия.' },
          { line: 'if (hasLicense)', explanation: 'Внутреннее вложенное условие: выполняется только если возраст >= 18.' },
        ],
        output: 'Вы можете взять автомобиль в аренду.',
        whyItWorks: 'Вложенные ветвления позволяют моделировать многоуровневые деревья принятия решений.',
      },
      {
        id: 'ex-8-5',
        title: 'Пример 5. Тернарный оператор как компактная замена if-else',
        description: 'Оператор ?: позволяет записать простое условие в одно выражение.',
        code: `#include <iostream>

int main() {
    int score = 75;

    // Синтаксис: (условие) ? значение_если_true : значение_если_false
    std::string verdict = (score >= 60) ? "Зачёт" : "Незачёт";

    std::cout << "Результат: " << verdict << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: '(score >= 60) ? "Зачёт" : "Незачёт"', explanation: 'Тернарный условный оператор возвращает одно из двух значений.' },
        ],
        output: 'Результат: Зачёт',
        whyItWorks: 'Тернарный оператор вычисляется прямо в выражении присваивания.',
      },
    ],
    practiceTasks: [
      {
        id: 't-8-1',
        difficulty: 'EASY',
        title: 'Задача 8.1: Четное или нечетное',
        description: 'Считайте целое число `n`. Если оно четное, выведите слово `EVEN`, если нечетное — `ODD`.',
        inputFormat: 'Одно целое число.',
        outputFormat: '`EVEN` или `ODD`.',
        sampleCases: [{ input: '4', output: 'EVEN' }, { input: '7', output: 'ODD' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    // Ваш код\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    if (n % 2 == 0) {\n        std::cout << "EVEN" << std::endl;\n    } else {\n        std::cout << "ODD" << std::endl;\n    }\n    return 0;\n}`,
        testCases: [
          { input: '4', expectedOutput: 'EVEN', isHidden: false },
          { input: '7', expectedOutput: 'ODD', isHidden: false },
          { input: '0', expectedOutput: 'EVEN', isHidden: true },
        ],
      },
      {
        id: 't-8-2',
        difficulty: 'EASY',
        title: 'Задача 8.2: Большее из двух чисел',
        description: 'Считайте два различных целых числа. Выведите наибольшее из них.',
        inputFormat: 'Два целых числа.',
        outputFormat: 'Одно целое число — максимум.',
        sampleCases: [{ input: '15 42', output: '42' }, { input: '-5 -10', output: '-5' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int a, b;\n    std::cin >> a >> b;\n    // Ваш код\n    return 0;\n}`,
        testCases: [
          { input: '15 42', expectedOutput: '42', isHidden: false },
          { input: '-5 -10', expectedOutput: '-5', isHidden: false },
        ],
      },
      {
        id: 't-8-3',
        difficulty: 'EASY',
        title: 'Задача 8.3: Модуль числа (абсолютная величина)',
        description: 'Дано целое число. Выведите его модуль (абсолютную величину). Не используйте функцию std::abs, напишите условие с if.',
        inputFormat: 'Целое число.',
        outputFormat: 'Положительное число или ноль.',
        sampleCases: [{ input: '-17', output: '17' }, { input: '25', output: '25' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    // Если n < 0, умножьте на -1\n    return 0;\n}`,
        testCases: [
          { input: '-17', expectedOutput: '17', isHidden: false },
          { input: '25', expectedOutput: '25', isHidden: false },
          { input: '0', expectedOutput: '0', isHidden: true },
        ],
      },
      {
        id: 't-8-4',
        difficulty: 'MEDIUM',
        title: 'Задача 8.4: Классификатор школьной оценки',
        description: 'Дана оценка от 1 до 5. Выведите ее словесное описание:\n5 -> `EXCELLENT`\n4 -> `GOOD`\n3 -> `SATISFACTORY`\n2 или 1 -> `POOR`',
        inputFormat: 'Оценка (число от 1 до 5).',
        outputFormat: 'Словесное описание.',
        sampleCases: [{ input: '5', output: 'EXCELLENT' }, { input: '3', output: 'SATISFACTORY' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int mark;\n    std::cin >> mark;\n    // Ваш код с else if\n    return 0;\n}`,
        testCases: [
          { input: '5', expectedOutput: 'EXCELLENT', isHidden: false },
          { input: '4', expectedOutput: 'GOOD', isHidden: false },
          { input: '3', expectedOutput: 'SATISFACTORY', isHidden: false },
          { input: '2', expectedOutput: 'POOR', isHidden: false },
        ],
      },
      {
        id: 't-8-5',
        difficulty: 'MEDIUM',
        title: 'Задача 8.5: Скидка в магазине',
        description: 'Сумма покупки `sum`. Если `sum > 1000`, магазин дарит скидку 10% (к оплате `sum * 0.9`). Иначе скидки нет. Выведите итоговую сумму к оплате.',
        inputFormat: 'Число double sum.',
        outputFormat: 'Итоговая сумма.',
        sampleCases: [{ input: '1500', output: '1350' }, { input: '800', output: '800' }],
        starterCode: `#include <iostream>\n\nint main() {\n    double sum;\n    std::cin >> sum;\n    // Ваш код\n    return 0;\n}`,
        testCases: [
          { input: '1500', expectedOutput: '1350', isHidden: false },
          { input: '800', expectedOutput: '800', isHidden: false },
        ],
      },
      {
        id: 't-8-6',
        difficulty: 'MEDIUM',
        title: 'Задача 8.6: Максимум из трех чисел',
        description: 'Считайте три целых числа и найдите максимальное из них с помощью вложенных или цепочечных условий.',
        inputFormat: 'Три числа.',
        outputFormat: 'Одно максимальное число.',
        sampleCases: [{ input: '10 45 23', output: '45' }, { input: '9 9 3', output: '9' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int a, b, c;\n    std::cin >> a >> b >> c;\n    int mx = a;\n    if (b > mx) mx = b;\n    if (c > mx) mx = c;\n    std::cout << mx << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '10 45 23', expectedOutput: '45', isHidden: false },
          { input: '9 9 3', expectedOutput: '9', isHidden: false },
          { input: '-1 -5 -2', expectedOutput: '-1', isHidden: true },
        ],
      },
      {
        id: 't-8-7',
        difficulty: 'HARD',
        title: 'Задача 8.7: Проверка года на високосность',
        description: 'Год является високосным (366 дней), если он делится на 4, но не делится на 100, ЛИБО делится на 400. Выведите `YES`, если год високосный, и `NO` иначе.',
        inputFormat: 'Год (натуральное число).',
        outputFormat: '`YES` или `NO`.',
        sampleCases: [{ input: '2024', output: 'YES' }, { input: '1900', output: 'NO' }, { input: '2000', output: 'YES' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int year;\n    std::cin >> year;\n    // Ваш код\n    return 0;\n}`,
        testCases: [
          { input: '2024', expectedOutput: 'YES', isHidden: false },
          { input: '1900', expectedOutput: 'NO', isHidden: false },
          { input: '2000', expectedOutput: 'YES', isHidden: false },
          { input: '2026', expectedOutput: 'NO', isHidden: true },
        ],
      },
      {
        id: 't-8-8',
        difficulty: 'HARD',
        title: 'Задача 8.8: Ладья на шахматной доске',
        description: 'Даны координаты двух клеток шахматной доски (номер строки и столбца от 1 до 8): `x1 y1 x2 y2`. Шахматная ладья ходит по горизонтали или вертикали. Определите, может ли ладья за один ход перейти из первой клетки во вторую. Выведите `YES` или `NO`.',
        inputFormat: '4 числа от 1 до 8.',
        outputFormat: '`YES` или `NO`.',
        sampleCases: [{ input: '1 1 1 8', output: 'YES' }, { input: '2 3 4 5', output: 'NO' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int x1, y1, x2, y2;\n    std::cin >> x1 >> y1 >> x2 >> y2;\n    if (x1 == x2 || y1 == y2) {\n        std::cout << "YES" << std::endl;\n    } else {\n        std::cout << "NO" << std::endl;\n    }\n    return 0;\n}`,
        testCases: [
          { input: '1 1 1 8', expectedOutput: 'YES', isHidden: false },
          { input: '2 3 4 5', expectedOutput: 'NO', isHidden: false },
          { input: '4 4 1 4', expectedOutput: 'YES', isHidden: true },
        ],
      },
    ],
    quiz: [
      {
        question: 'Что произойдет, если условие в операторе if окажется ложным (false), а ветка else отсутствует?',
        options: [
          'Тело if просто пропустится, программа продолжит работу со следующей инструкции',
          'Программа завершится аварийно',
          'Компьютер выдаст ошибку компиляции',
          'Будет выведено предупреждение',
        ],
        correctIndex: 0,
        explanation: 'Без ветки else ложное условие означает просто пропуск блока инструкций if.',
      },
      {
        question: 'Что случится при таком коде: if (x > 0); { std::cout << "OK"; }?',
        options: [
          '"OK" выведется ВСЕГДА, так как точка с запятой сразу после круглых скобок завершила if',
          '"OK" выведется только если x > 0',
          'Ошибка компиляции из-за точки с запятой',
          'Программа зависнет',
        ],
        correctIndex: 0,
        explanation: 'Точка с запятой считается пустым телом оператора if, поэтому блок в скобках {} превращается в независимый и выполняется всегда.',
      },
      {
        question: 'Сколько веток else может соответствовать одному оператору if?',
        options: ['Не более одной', 'Сколько угодно', 'Ровно две', 'Минимум три'],
        correctIndex: 0,
        explanation: 'У одного if может быть только одна завершающая ветка else.',
      },
      {
        question: 'Как выполняется цепочка if - else if - else?',
        options: [
          'Сверху вниз до первого истинного условия; после выполнения ветки вся остальная цепочка пропускается',
          'Выполняются абсолютно все ветки подряд',
          'В случайном порядке',
          'Снизу вверх',
        ],
        correctIndex: 0,
        explanation: 'Каскад гарантирует выполнение максимум одного блока — того, чье условие совпало первым.',
      },
      {
        question: 'Какой оператор называется тернарным в C++?',
        options: ['?: (условие ? значение1 : значение2)', 'if-else', 'switch-case', '=='],
        correctIndex: 0,
        explanation: 'Тернарный оператор принимает три операнда: условие, вариант true и вариант false.',
      },
      {
        question: 'Что означает ключевое слово else?',
        options: [
          '«Иначе»: блок кода, который выполняется, если предыдущие условия ложны',
          'Повторить цикл заново',
          'Завершить программу',
          'Создать новую переменную',
        ],
        correctIndex: 0,
        explanation: 'else задает ветвь программы на случай невыполнения предшествующего условия.',
      },
      {
        question: 'Что выведет код: int a = 3; if (a > 5) std::cout << 1; else if (a > 2) std::cout << 2; else std::cout << 3;?',
        options: ['2', '1', '3', '23'],
        correctIndex: 0,
        explanation: 'Первое условие (3 > 5) ложно. Второе (3 > 2) истинно — печатается 2, а ветка else игнорируется.',
      },
      {
        question: 'Обязательно ли оборачивать тело if в фигурные скобки {}, если в нем 1 команда?',
        options: [
          'Синтаксически нет, но настоятельно рекомендуется для избежания багов при расширении кода',
          'Да, стандарт C++ строго запрещает опускать скобки',
          'Нет, скобки вообще не нужны в C++',
          'Только если условие сложное',
        ],
        correctIndex: 0,
        explanation: 'Для одной инструкции скобки необязательны, но их пропуск признан источником многих критических уязвимостей в ПО.',
      },
      {
        question: 'Что выведет: int x = 0; if (x) std::cout << "A"; else std::cout << "B";?',
        options: ['B (так как число 0 трактуется как false)', 'A', 'AB', 'Ничего'],
        correctIndex: 0,
        explanation: 'В C++ число 0 преобразуется в булево значение false, поэтому управление перейдет в ветку else.',
      },
      {
        question: 'Может ли ветка else стоять перед веткой else if?',
        options: [
          'Нет, else обязан быть строго последним в конструкции',
          'Да, порядок не имеет значения',
          'Только если нет других условий',
          'Зависит от компилятора',
        ],
        correctIndex: 0,
        explanation: 'Ветка else является всеобъемлющим финальным блоком и обязана закрывать всю цепочку условий.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 8.1: Классификатор треугольника по сторонам',
        difficulty: 'Базовый',
        description: 'Даны три стороны треугольника a, b, c. Выведите: `EQUILATERAL` (равносторонний, все стороны равны), `ISOSCELES` (равнобедренный, две равны) или `VERSATILE` (разносторонний).',
        inputFormat: 'Три числа.',
        outputFormat: 'Тип треугольника.',
        sample: 'EQUILATERAL',
      },
      {
        title: 'ДЗ 8.2: Координатная четверть плоскости',
        difficulty: 'Средний',
        description: 'Точка на плоскости задана ненулевыми координатами X и Y. Выведите номер координатной четверти (1, 2, 3 или 4).',
        inputFormat: 'Два числа X и Y.',
        outputFormat: 'Номер четверти.',
        sample: '1',
      },
      {
        title: 'ДЗ 8.3: Шахматный конь',
        difficulty: 'Повышенный',
        description: 'Даны координаты клетки начала и конца для шахматного коня `x1 y1 x2 y2` (от 1 до 8). Конь ходит буквой «Г»: смещение на 2 клетки по одной оси и на 1 клетку по другой: `dx*dy == 2`. Выведите `YES` или `NO`.',
        inputFormat: '4 числа от 1 до 8.',
        outputFormat: '`YES` или `NO`.',
        sample: 'YES',
      },
    ],
    summary: {
      takeaways: [
        'Оператор if направляет поток выполнения программы по одной из ветвей.',
        'Блок else выполняется тогда и только тогда, когда условие if оказалось ложным.',
        'Цепочка else if позволяет выбирать одно действие из нескольких взаимоисключающих вариантов.',
        'Всегда оформляйте блоки ветвлений фигурными скобками {} для надежности кода.',
      ],
      keyConstructs: [
        { construct: 'if (cond) { ... }', syntax: 'if (x > 0) { ... }', description: 'Базовое ветвление' },
        { construct: 'else { ... }', syntax: 'else { ... }', description: 'Альтернативная ветвь' },
        { construct: 'else if (cond) { ... }', syntax: 'else if (x == 0) { ... }', description: 'Дополнительное условие' },
        { construct: 'cond ? a : b', syntax: 'int res = (x > y) ? x : y;', description: 'Тернарный оператор выбора' },
      ],
      skillsChecklist: [
        'Умею создавать ветвления с помощью if, else и else if.',
        'Умею находить максимальное и минимальное значение из набора чисел.',
        'Понимаю, как работают вложенные условия.',
      ],
    },
  },

  // --- УРОК 9 ---
  {
    lessonNum: 9,
    weekIndex: 2,
    title: 'Урок 9. Логические связки &&, ||, ! и оператор switch-case',
    shortDesc: 'Логическое И (&&), ИЛИ (||), НЕ (!). Короткое замыкание (Short-circuit). Множественный выбор switch-case и break.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Логические операторы: && (И, конъюнкция), || (ИЛИ, дизъюнкция), ! (НЕ, инверсия).',
        'Таблицы истинности и правила вычисления сложных предикатов.',
        'Механизм короткого замыкания (Short-circuit evaluation) и защита от падений программы.',
        'Оператор множественного выбора switch-case, роль ключевых слов break и default.',
      ],
      skills: [
        'Построение составных условий любой сложности (проверка диапазонов, валидация логинов/паролей).',
        'Оптимизация логических проверок для безопасности вычислений.',
        'Использование switch-case для меню, командных интерпретаторов и конечных автоматов.',
      ],
      competencies: [
        'Математическая культура булевой алгебры.',
        'Способность писать легко читаемый код без избыточной вложенности if.',
      ],
    },
    theorySections: [
      {
        id: 'sec-9-logical-operators',
        title: '1. Логические связки: && (И), || (ИЛИ), ! (НЕ)',
        content: `Когда для принятия решения нужно проверить несколько условий одновременно, используются логические связки:

1. **\`&&\` — Логическое И (AND)**:
   - Истинно тогда и только тогда, когда **ОБА** подусловия истинны.
   - Пример: \`x >= 10 && x <= 20\` (число строго внутри отрезка [10, 20]).
2. **\`||\` — Логическое ИЛИ (OR)**:
   - Истинно, если **ХОТЯ БЫ ОДНО** из условий истинно.
   - Пример: \`day == 6 || day == 7\` (суббота или воскресенье).
3. **\`!\` — Логическое НЕ (NOT, инверсия)**:
   - Переворачивает булево значение на противоположное: \`!true\` превращается в \`false\`.
   - Пример: \`!isGameOver\` (пока игра не окончена).`,
      },
      {
        id: 'sec-9-short-circuit',
        title: '2. Ленивые вычисления и короткое замыкание (Short-circuit)',
        content: `В C++ вычисление логических выражений происходит «лениво» (слева направо):
- Для **\`A && B\`**: если \`A\` оказалось \`false\`, то результат **ГАРАНТИРОВАННО** будет \`false\`. Компьютер даже **не станет вычислять \`B\`**!
- Для **\`A || B\`**: если \`A\` оказалось \`true\`, результат уже \`true\`. Вторая часть \`B\` не выполняется.

💡 **Как это спасает от ошибок**:
\`\`\`cpp
if (b != 0 && a / b > 2) { ... }
\`\`\`
Если \`b == 0\`, первая проверка вернет \`false\`, и деление \`a / b\` **никогда не произойдет**, защищая программу от аварийного падения!`,
      },
      {
        id: 'sec-9-switch-case',
        title: '3. Оператор выбора switch-case',
        content: `Когда одна целочисленная или символьная переменная сравнивается на точное равенство с фиксированными константами, каскад \`if-else if\` выглядит громоздко. В этом случае используется оператор \`switch\`:
\`\`\`cpp
switch (dayNumber) {
    case 1: std::cout << "Понедельник"; break;
    case 2: std::cout << "Вторник"; break;
    case 3: std::cout << "Среда"; break;
    default: std::cout << "Некорректный день"; break;
}
\`\`\`
⚠️ **Роль break**:
Если забыть слово \`break;\`, управление «провалится» вниз (fall-through) и выполнит следующий case, даже если условие не совпало!`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Забытый оператор break в блоке switch',
        badCode: `switch(x) {\n    case 1: std::cout << "1"; // Забыт break!\n    case 2: std::cout << "2"; break;\n}`,
        goodCode: `switch(x) {\n    case 1: std::cout << "1"; break;\n    case 2: std::cout << "2"; break;\n}`,
        explanation: 'Без break при x=1 программа выведет и 1, и 2 (эффект сквозного проваливания).',
      },
      {
        title: 'Попытка использовать switch со строками std::string или дробными числами double',
        badCode: `switch(name) { case "Alex": ... } // ОШИБКА КОМПИЛЯЦИИ!`,
        goodCode: `if (name == "Alex") { ... } // Строки проверяются через if-else!`,
        explanation: 'В C++ оператор switch работает ТОЛЬКО с целочисленными типами (int, char, enum). Строки и double не поддерживаются.',
      },
    ],
    teacherTips: [
      'Всегда группируйте сложные условия скобками: (a && b) || (c && d), чтобы не полагаться на память о приоритетах операций.',
      'Всегда добавляйте секцию default: в switch — это перехватит неожиданные входные данные.',
    ],
    examples: [
      {
        id: 'ex-9-1',
        title: 'Пример 1. Проверка попадания числа в диапазон от 10 до 50',
        description: 'Использование оператора && для задания двойного числового ограничения.',
        code: `#include <iostream>

int main() {
    int x;
    std::cin >> x;

    if (x >= 10 && x <= 50) {
        std::cout << "Число " << x << " лежит в диапазоне [10, 50]" << std::endl;
    } else {
        std::cout << "Число вне диапазона" << std::endl;
    }

    return 0;
}`,
        explanationLines: [
          { line: 'x >= 10 && x <= 50', explanation: 'Оба условия обязаны быть истинными одновременно.' },
        ],
        output: 'Число 25 лежит в диапазоне [10, 50]',
        whyItWorks: 'Логическое И связывает два условия в единый предикат.',
      },
      {
        id: 'ex-9-2',
        title: 'Пример 2. Проверка выходного дня через логическое ИЛИ (||)',
        description: 'Проверка дня недели на субботу (6) или воскресенье (7).',
        code: `#include <iostream>

int main() {
    int day;
    std::cin >> day;

    if (day == 6 || day == 7) {
        std::cout << "Ура, выходной день!" << std::endl;
    } else if (day >= 1 && day <= 5) {
        std::cout << "Будний рабочий день." << std::endl;
    } else {
        std::cout << "Ошибка: номер дня должен быть от 1 до 7!" << std::endl;
    }

    return 0;
}`,
        explanationLines: [
          { line: 'day == 6 || day == 7', explanation: 'Если верно хотя бы одно из двух равенств, условие выполнено.' },
        ],
        output: 'Ура, выходной день!',
        whyItWorks: 'Оператор || возвращает true при истинности любого операнда.',
      },
      {
        id: 'ex-9-3',
        title: 'Пример 3. Простое консольное меню на switch-case',
        description: 'Обработка числового выбора пользователя.',
        code: `#include <iostream>

int main() {
    int choice;
    std::cin >> choice;

    switch (choice) {
        case 1:
            std::cout << "Запуск новой игры..." << std::endl;
            break;
        case 2:
            std::cout << "Загрузка сохранения..." << std::endl;
            break;
        case 3:
            std::cout << "Открытие настроек..." << std::endl;
            break;
        case 4:
            std::cout << "Выход из программы." << std::endl;
            break;
        default:
            std::cout << "Неизвестный пункт меню!" << std::endl;
            break;
    }

    return 0;
}`,
        explanationLines: [
          { line: 'switch (choice)', explanation: 'Выбор ветки в зависимости от значения choice.' },
          { line: 'break;', explanation: 'Прерывает выполнение switch и переходит за его пределы.' },
          { line: 'default:', explanation: 'Срабатывает, если ни один case не подошел.' },
        ],
        output: 'Запуск новой игры...',
        whyItWorks: 'Процессор выполняет быстрый переход по таблице адресов (jump table) прямо на нужную метку case.',
      },
      {
        id: 'ex-9-4',
        title: 'Пример 4. Обработка символьных команд через switch (char)',
        description: 'Управление движением персонажа клавишами W, A, S, D.',
        code: `#include <iostream>

int main() {
    char key;
    std::cin >> key;

    switch (key) {
        case 'w':
        case 'W':
            std::cout << "Игрок идет ВВЕРХ" << std::endl;
            break;
        case 's':
        case 'S':
            std::cout << "Игрок идет ВНИЗ" << std::endl;
            break;
        case 'a':
        case 'A':
            std::cout << "Игрок идет ВЛЕВО" << std::endl;
            break;
        case 'd':
        case 'D':
            std::cout << "Игрок идет ВПРАВО" << std::endl;
            break;
        default:
            std::cout << "Неизвестная клавиша управления" << std::endl;
            break;
    }

    return 0;
}`,
        explanationLines: [
          { line: 'case \'w\': case \'W\':', explanation: 'Осознанное объединение меток без break для обработки и строчных, и заглавных букв.' },
        ],
        output: 'Игрок идет ВВЕРХ',
        whyItWorks: 'Сквозное выполнение позволяет привязать одно и то же действие к нескольким вариантам выбора.',
      },
      {
        id: 'ex-9-5',
        title: 'Пример 5. Простой калькулятор с оператором char',
        description: 'Считывание двух чисел и знака операции: +, -, *, /.',
        code: `#include <iostream>

int main() {
    double a, b;
    char op;
    std::cin >> a >> op >> b;

    switch (op) {
        case '+': std::cout << "Ответ: " << a + b << std::endl; break;
        case '-': std::cout << "Ответ: " << a - b << std::endl; break;
        case '*': std::cout << "Ответ: " << a * b << std::endl; break;
        case '/':
            if (b != 0) {
                std::cout << "Ответ: " << a / b << std::endl;
            } else {
                std::cout << "Ошибка: деление на ноль!" << std::endl;
            }
            break;
        default:
            std::cout << "Неизвестная операция" << std::endl;
            break;
    }

    return 0;
}`,
        explanationLines: [
          { line: 'std::cin >> a >> op >> b;', explanation: 'Считывает формат вида: 15.5 + 4.5.' },
          { line: 'case \'/\': if (b != 0)...', explanation: 'Обязательная проверка делителя на ноль.' },
        ],
        output: 'Ответ: 20',
        whyItWorks: 'Символьный оператор направляет вычисления в соответствующий арифметический блок.',
      },
    ],
    practiceTasks: [
      {
        id: 't-9-1',
        difficulty: 'EASY',
        title: 'Задача 9.1: Попадание в интервал [1, 100]',
        description: 'Считайте целое число. Если оно находится в диапазоне от 1 до 100 включительно, выведите `IN`, иначе `OUT`.',
        inputFormat: 'Целое число.',
        outputFormat: '`IN` или `OUT`.',
        sampleCases: [{ input: '50', output: 'IN' }, { input: '150', output: 'OUT' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int x;\n    std::cin >> x;\n    // Ваш код с &&\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n\nint main() {\n    int x;\n    std::cin >> x;\n    if (x >= 1 && x <= 100) {\n        std::cout << "IN" << std::endl;\n    } else {\n        std::cout << "OUT" << std::endl;\n    }\n    return 0;\n}`,
        testCases: [
          { input: '50', expectedOutput: 'IN', isHidden: false },
          { input: '150', expectedOutput: 'OUT', isHidden: false },
          { input: '1', expectedOutput: 'IN', isHidden: true },
          { input: '100', expectedOutput: 'IN', isHidden: true },
        ],
      },
      {
        id: 't-9-2',
        difficulty: 'EASY',
        title: 'Задача 9.2: Определение времен года по номеру месяца',
        description: 'Пользователь вводит номер месяца (1..12). Выведите сезон на английском:\n12, 1, 2 -> `WINTER`\n3, 4, 5 -> `SPRING`\n6, 7, 8 -> `SUMMER`\n9, 10, 11 -> `AUTUMN`',
        inputFormat: 'Число от 1 до 12.',
        outputFormat: '`WINTER`, `SPRING`, `SUMMER` или `AUTUMN`.',
        sampleCases: [{ input: '1', output: 'WINTER' }, { input: '7', output: 'SUMMER' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int m;\n    std::cin >> m;\n    // Ваш код\n    return 0;\n}`,
        testCases: [
          { input: '1', expectedOutput: 'WINTER', isHidden: false },
          { input: '7', expectedOutput: 'SUMMER', isHidden: false },
          { input: '4', expectedOutput: 'SPRING', isHidden: true },
          { input: '10', expectedOutput: 'AUTUMN', isHidden: true },
        ],
      },
      {
        id: 't-9-3',
        difficulty: 'EASY',
        title: 'Задача 9.3: Простой калькулятор на 4 действия',
        description: 'Считайте два числа `a, b` и символ операции `op` (+, -, *). Выведите результат операции.',
        inputFormat: 'Два целых числа и символ операции.',
        outputFormat: 'Одно целое число — ответ.',
        sampleCases: [{ input: '10 5 +', output: '15' }, { input: '20 4 *', output: '80' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int a, b;\n    char op;\n    std::cin >> a >> b >> op;\n    // switch(op)\n    return 0;\n}`,
        testCases: [
          { input: '10 5 +', expectedOutput: '15', isHidden: false },
          { input: '20 4 *', expectedOutput: '80', isHidden: false },
          { input: '15 8 -', expectedOutput: '7', isHidden: true },
        ],
      },
      {
        id: 't-9-4',
        difficulty: 'MEDIUM',
        title: 'Задача 9.4: Проверка валидности даты (число дней в месяце)',
        description: 'Даны номер месяца (1..12) и число дней в нем. Для февраля (2) считаем 28 дней. Для 4, 6, 9, 11 месяцев — 30 дней. Для остальных — 31 день. Проверьте день `day`. Если день корректен для этого месяца, выведите `VALID`, иначе `INVALID`.',
        inputFormat: 'Два числа: месяц и день.',
        outputFormat: '`VALID` или `INVALID`.',
        sampleCases: [{ input: '2 28', output: 'VALID' }, { input: '2 30', output: 'INVALID' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int m, d;\n    std::cin >> m >> d;\n    // Ваш код\n    return 0;\n}`,
        testCases: [
          { input: '2 28', expectedOutput: 'VALID', isHidden: false },
          { input: '2 30', expectedOutput: 'INVALID', isHidden: false },
          { input: '4 31', expectedOutput: 'INVALID', isHidden: true },
        ],
      },
      {
        id: 't-9-5',
        difficulty: 'MEDIUM',
        title: 'Задача 9.5: Светофор (обработка цвета)',
        description: 'Символ цвета светофора: \'R\' (красный), \'Y\' (желтый), \'G\' (зеленый). Реализуйте через switch вывод инструкций:\n\'R\' -> `STOP`\n\'Y\' -> `WAIT`\n\'G\' -> `GO`\nлюбой другой -> `ERROR`',
        inputFormat: 'Один символ char.',
        outputFormat: 'Одно слово.',
        sampleCases: [{ input: 'R', output: 'STOP' }, { input: 'G', output: 'GO' }],
        starterCode: `#include <iostream>\n\nint main() {\n    char c;\n    std::cin >> c;\n    // switch(c)\n    return 0;\n}`,
        testCases: [
          { input: 'R', expectedOutput: 'STOP', isHidden: false },
          { input: 'G', expectedOutput: 'GO', isHidden: false },
          { input: 'Y', expectedOutput: 'WAIT', isHidden: true },
          { input: 'X', expectedOutput: 'ERROR', isHidden: true },
        ],
      },
      {
        id: 't-9-6',
        difficulty: 'MEDIUM',
        title: 'Задача 9.6: Число делится на 2 ИЛИ на 3, но НЕ на 6',
        description: 'Дано целое число. Проверьте, делится ли оно на 2 или на 3, но при этом НЕ делится на 6 (то есть не делится на оба сразу). Выведите `1` или `0`.',
        inputFormat: 'Одно целое число.',
        outputFormat: '`1` или `0`.',
        sampleCases: [{ input: '4', output: '1' }, { input: '6', output: '0' }, { input: '9', output: '1' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    // Ваш код\n    return 0;\n}`,
        testCases: [
          { input: '4', expectedOutput: '1', isHidden: false },
          { input: '6', expectedOutput: '0', isHidden: false },
          { input: '9', expectedOutput: '1', isHidden: false },
        ],
      },
      {
        id: 't-9-7',
        difficulty: 'HARD',
        title: 'Задача 9.7: Король на шахматной доске',
        description: 'Шахматный король перемещается на одну клетку в любом направлении (разница координат по горизонтали <= 1 И по вертикали <= 1). Даны `x1 y1 x2 y2` (1..8). Определите, может ли король сделать ход из (x1, y1) в (x2, y2). Выведите `YES` или `NO`.',
        inputFormat: '4 числа от 1 до 8.',
        outputFormat: '`YES` или `NO`.',
        sampleCases: [{ input: '4 4 5 5', output: 'YES' }, { input: '4 4 6 6', output: 'NO' }],
        starterCode: `#include <iostream>\n#include <cmath>\n\nint main() {\n    int x1, y1, x2, y2;\n    std::cin >> x1 >> y1 >> x2 >> y2;\n    int dx = std::abs(x1 - x2);\n    int dy = std::abs(y1 - y2);\n    if (dx <= 1 && dy <= 1 && (dx + dy > 0)) {\n        std::cout << "YES" << std::endl;\n    } else {\n        std::cout << "NO" << std::endl;\n    }\n    return 0;\n}`,
        testCases: [
          { input: '4 4 5 5', expectedOutput: 'YES', isHidden: false },
          { input: '4 4 6 6', expectedOutput: 'NO', isHidden: false },
        ],
      },
      {
        id: 't-9-8',
        difficulty: 'HARD',
        title: 'Задача 9.8: Определение слона на шахматной доске',
        description: 'Шахматный слон ходит строго по диагоналям: абсолютная разница строк равна абсолютной разнице столбцов (`|x1 - x2| == |y1 - y2|`). Даны координаты `x1 y1 x2 y2`. Выведите `YES` или `NO`.',
        inputFormat: '4 числа от 1 до 8.',
        outputFormat: '`YES` или `NO`.',
        sampleCases: [{ input: '2 2 5 5', output: 'YES' }, { input: '2 2 2 5', output: 'NO' }],
        starterCode: `#include <iostream>\n#include <cmath>\n\nint main() {\n    int x1, y1, x2, y2;\n    std::cin >> x1 >> y1 >> x2 >> y2;\n    if (std::abs(x1 - x2) == std::abs(y1 - y2) && (x1 != x2)) {\n        std::cout << "YES" << std::endl;\n    } else {\n        std::cout << "NO" << std::endl;\n    }\n    return 0;\n}`,
        testCases: [
          { input: '2 2 5 5', expectedOutput: 'YES', isHidden: false },
          { input: '2 2 2 5', expectedOutput: 'NO', isHidden: false },
        ],
      },
    ],
    quiz: [
      {
        question: 'Когда логическое выражение (A && B) возвращает true?',
        options: [
          'Только когда оба операнда A и B истинны',
          'Когда хотя бы один из них истинен',
          'Когда оба операнда ложны',
          'Всегда',
        ],
        correctIndex: 0,
        explanation: 'Оператор && (логическое И) требует одновременной истинности обеих частей.',
      },
      {
        question: 'Что такое короткое замыкание (Short-circuit evaluation) в выражении (false && func())?',
        options: [
          'Функция func() вообще не будет вызвана, так как результат всего выражения уже заведомо false',
          'Процессор компьютера сгорит',
          'func() вызовется дважды',
          'Программа выдаст ошибку компиляции',
        ],
        correctIndex: 0,
        explanation: 'Компилятор C++ оптимизирует логику: если левая часть И ложна, правая часть не вычисляется вовсе.',
      },
      {
        question: 'Что произойдет, если в блоке switch забыть написать break в конце case?',
        options: [
          'Произойдет проваливание (fall-through): код следующего case выполнится без проверки',
          'Компилятор откажется собирать программу',
          'Программа аварийно завершится',
          'Сработает блок default',
        ],
        correctIndex: 0,
        explanation: 'Без break управление просто перетекает на следующую строчку кода нижестоящего case.',
      },
      {
        question: 'Какие типы данных МОГУТ использоваться в качестве селектора в операторе switch в C++?',
        options: [
          'Только целочисленные типы (int, char, bool, enum)',
          'Любые типы, включая std::string и double',
          'Только строки std::string',
          'Только вещественные числа float',
        ],
        correctIndex: 0,
        explanation: 'switch в C++ строго ограничен целочисленными типами (integral types). Строки и double запрещены.',
      },
      {
        question: 'Какое действие выполняет логический оператор ! (восклицательный знак)?',
        options: [
          'Логическое отрицание (инверсия): превращает true в false, а false в true',
          'Вычисляет факториал числа',
          'Увеличивает громкость звука',
          'Завершает текущую строку',
        ],
        correctIndex: 0,
        explanation: 'Унарный оператор ! инвертирует логическое значение.',
      },
      {
        question: 'Чему равен результат выражения: true || false && false (у && приоритет выше, чем у ||)?',
        options: ['true', 'false', '0', 'Ошибка приоритета'],
        correctIndex: 0,
        explanation: 'Сначала (false && false) = false, затем (true || false) = true.',
      },
      {
        question: 'Зачем в операторе switch используется метка default:?',
        options: [
          'Для обработки случая, когда ни одно из значений case не совпало',
          'Она обязательна в самом начале switch',
          'Для очистки памяти',
          'Для перезапуска switch заново',
        ],
        correctIndex: 0,
        explanation: 'Метка default выполняется как fallback-сценарий при отсутствии точных совпадений.',
      },
      {
        question: 'Как записать условие: «число x НЕ равно ни 5, ни 10»?',
        options: ['x != 5 && x != 10', 'x != 5 || x != 10', 'x != (5 || 10)', '!(x == 5 || 10)'],
        correctIndex: 0,
        explanation: 'Число должно одновременно отличаться от 5 И отличаться от 10: x != 5 && x != 10.',
      },
      {
        question: 'Что делает выражение: if (!(x > 0))?',
        options: [
          'Проверяет, что x меньше либо равен 0 (x <= 0)',
          'Проверяет, что x равен 0',
          'Проверяет, что x больше 0',
          'Вызывает ошибку',
        ],
        correctIndex: 0,
        explanation: 'Отрицание строгого неравенства (x > 0) дает нестрогое обратное (x <= 0).',
      },
      {
        question: 'Сколько раз может встретиться ветка default в одном операторе switch?',
        options: ['Не более одного раза', 'Сколько угодно раз', 'Минимум два раза', 'Ровно три раза'],
        correctIndex: 0,
        explanation: 'default определяет общий альтернативный случай и может присутствовать максимум в одном экземпляре.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 9.1: Счастливый билет через логику',
        difficulty: 'Базовый',
        description: 'Считайте 4 цифры билета: a, b, c, d. Проверьте равенство сумм первых двух и последних двух цифр: `a + b == c + d`. Выведите `LUCKY` или `ORDINARY`.',
        inputFormat: '4 цифры через пробел.',
        outputFormat: '`LUCKY` или `ORDINARY`.',
        sample: 'LUCKY',
      },
      {
        title: 'ДЗ 9.2: Определение типа символа',
        difficulty: 'Средний',
        description: 'Считайте символ char. Выведите: `DIGIT` (если символ от \'0\' до \'9\'), `UPPER` (если от \'A\' до \'Z\'), `LOWER` (если от \'a\' до \'z\') или `OTHER`.',
        inputFormat: 'Один символ.',
        outputFormat: 'Одно слово.',
        sample: 'DIGIT',
      },
      {
        title: 'ДЗ 9.3: Ферзь на шахматной доске',
        difficulty: 'Повышенный',
        description: 'Ферзь ходит и как ладья (по прямым линиям: `x1==x2 || y1==y2`), и как слон (по диагоналям: `|x1-x2| == |y1-y2|`). Даны координаты `x1 y1 x2 y2`. Выведите `YES`, если ход возможен, и `NO` иначе.',
        inputFormat: '4 числа от 1 до 8.',
        outputFormat: '`YES` или `NO`.',
        sample: 'YES',
      },
    ],
    summary: {
      takeaways: [
        'Оператор && (И) требует одновременного выполнения условий.',
        'Оператор || (ИЛИ) требует выполнения хотя бы одного из условий.',
        'Оператор ! инвертирует логическое значение.',
        'Механизм короткого замыкания защищает программу от недопустимых операций (например, деления на ноль).',
        'Оператор switch-case идеален для выбора между фиксированными целочисленными значениями и символами.',
      ],
      keyConstructs: [
        { construct: '&&', syntax: 'if (a > 0 && b > 0)', description: 'Логическое И (конъюнкция)' },
        { construct: '||', syntax: 'if (x == 1 || x == 2)', description: 'Логическое ИЛИ (дизъюнкция)' },
        { construct: '!', syntax: 'if (!isReady)', description: 'Логическое НЕ (инверсия)' },
        { construct: 'switch-case', syntax: 'switch(val) { case 1: ... break; }', description: 'Множественный выбор' },
      ],
      skillsChecklist: [
        'Умею объединять проверки с помощью && и ||.',
        'Понимаю принцип работы короткого замыкания (short-circuit).',
        'Умею строить меню и парсеры команд с помощью switch-case.',
      ],
    },
  },
];

