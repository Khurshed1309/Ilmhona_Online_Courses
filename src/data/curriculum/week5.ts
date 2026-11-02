import { LessonData } from './types';

export const week5Lessons: LessonData[] = [
  // --- УРОК 13 ---
  {
    lessonNum: 13,
    weekIndex: 4,
    title: 'Урок 13. Функции: объявление, параметры, return и void',
    shortDesc: 'Принцип DRY (Don\'t Repeat Yourself), прототипы, сигнатура функции, возвращаемые типы данных, void.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Что такое функция в C++ и почему декомпозиция кода критически важна.',
        'Сигнатура функции: возвращаемый тип, имя, список параметров.',
        'Оператор return: возврат результата и завершение работы функции.',
        'Функции без возвращаемого значения: ключевое слово void.',
        'Порядок объявления функций: почему функцию нужно объявлять до main() или использовать прототипы.',
      ],
      skills: [
        'Выделение повторяющегося кода в переиспользуемые функции.',
        'Написание математических функций (вычисление площади, степени, максимума).',
        'Организация аккуратной структуры файла с прототипами функций.',
      ],
      competencies: [
        'Понимание модульности программ и принципа DRY (Don\'t Repeat Yourself).',
        'Подготовка к функциональной и объектно-ориентированной декомпозиции.',
      ],
    },
    theorySections: [
      {
        id: 'sec-13-functions-concept',
        title: '1. Понятие функции и принцип DRY',
        content: `**Функция** — это изолированный именованный блок кода, который решает одну конкретную подзадачу, может принимать входные данные (параметры) и возвращать результат.

Принцип **DRY (Don't Repeat Yourself — Не повторяйся)** гласит: если один и тот же фрагмент кода встречается в проекте дважды, его необходимо оформить в отдельную функцию.

Преимущества функций:
- **Переиспользование**: написав функцию один раз, ее можно вызывать сотни раз в разных местах.
- **Читаемость**: программа превращается в последовательность понятных действий: \`loadData(); processData(); printReport();\`.
- **Простота отладки**: если ошибка найдена внутри функции, она исправляется в одном месте, а не во всем проекте.`,
      },
      {
        id: 'sec-13-anatomy',
        title: '2. Анатомия функции в C++',
        content: `Синтаксис объявления функции:
\`\`\`cpp
тип_возврата имя_функции(тип_1 парам_1, тип_2 парам_2) {
    // Инструкции
    return результат;
}
\`\`\`
Пример:
\`\`\`cpp
int add(int a, int b) {
    return a + b;
}
\`\`\`
- \`int\` — тип значения, которое функция возвращает вызывающему коду.
- \`add\` — имя функции.
- \`(int a, int b)\` — параметры, которые функция принимает на вход.
- \`return a + b;\` — оператор, который вычисляет результат, возвращает его и **НЕМЕДЛЕННО ЗАВЕРШАЕТ** функцию.`,
      },
      {
        id: 'sec-13-void',
        title: '3. Функции типа void (процедуры)',
        content: `Если функции не нужно возвращать число или строку, а нужно лишь выполнить действие (например, напечатать приветствие, очистить экран или сохранить файл), ее типом возврата указывается **\`void\` (пустота)**:
\`\`\`cpp
void printGreeting(std::string name) {
    std::cout << "Привет, " << name << "!\\n";
    // return не обязателен
}
\`\`\`
В функциях \`void\` оператор \`return;\` (без аргумента) может использоваться для досрочного выхода.`,
      },
      {
        id: 'sec-13-prototypes',
        title: '4. Прототипы функций (Forward Declaration)',
        content: `Компилятор C++ читает файл строго сверху вниз. Если вызвать функцию до ее описания, компилятор выдаст ошибку: *identifier not found*.

Чтобы писать \`main()\` в начале файла, используют **прототипы функций** (предварительные объявления):
\`\`\`cpp
// Прототип (сигнатура с точкой с запятой вверху файла):
int square(int x);

int main() {
    std::cout << square(5); // Теперь компилятор знает, что square существует!
    return 0;
}

// Реализация функции (внизу файла):
int square(int x) {
    return x * x;
}
\`\`\``,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Код после оператора return',
        badCode: `int getBonus() {\n    return 100;\n    std::cout << "Бонус начислен!"; // ОШИБКА: недостижимый код (Unreachable Code)!\n}`,
        goodCode: `int getBonus() {\n    std::cout << "Бонус начислен!";\n    return 100;\n}`,
        explanation: 'Оператор return немедленно выходит из функции. Любой код после него никогда не выполнится.',
      },
      {
        title: 'Забытый оператор return в функции с типом не void',
        badCode: `int multiply(int a, int b) {\n    int res = a * b;\n    // Забыли return res; — вернется мусор из регистра процессора!\n}`,
        goodCode: `int multiply(int a, int b) {\n    return a * b;\n}`,
        explanation: 'Функция обязана вернуть значение заявленного типа во всех возможных ветках выполнения.',
      },
    ],
    teacherTips: [
      'Давайте функциям имена с глаголом: calculateArea(), printReport(), isValid() — это отражает действие.',
      'Одна функция должна решать ровно одну задачу (Single Responsibility Principle). Не объединяйте ввод, вычисления и вывод в одну функцию.',
    ],
    examples: [
      {
        id: 'ex-13-1',
        title: 'Пример 1. Простая функция сложения двух чисел',
        description: 'Объявление, передача аргументов и получение результата.',
        code: `#include <iostream>

int add(int a, int b) {
    return a + b;
}

int main() {
    int sum1 = add(10, 20);
    int sum2 = add(100, 250);

    std::cout << "Сумма 1: " << sum1 << std::endl;
    std::cout << "Сумма 2: " << sum2 << std::endl;
    std::cout << "Прямой вызов в cout: " << add(5, 7) << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'int add(int a, int b)', explanation: 'Функция принимает два целых числа и обещает вернуть int.' },
          { line: 'add(10, 20)', explanation: 'Вызов функции с фактическими аргументами 10 и 20.' },
        ],
        output: `Сумма 1: 30\nСумма 2: 350\nПрямой вызов в cout: 12`,
        whyItWorks: 'Функция вызывается трижды с разными данными, переиспользуя один и тот же машинный код.',
      },
      {
        id: 'ex-13-2',
        title: 'Пример 2. Функция void для печати декоративного баннера',
        description: 'Функция, выполняющая действие без возврата значения.',
        code: `#include <iostream>
#include <string>

void printHeader(std::string title) {
    std::cout << "==============================\\n";
    std::cout << "   " << title << "\\n";
    std::cout << "==============================\\n";
}

int main() {
    printHeader("ILMHONA C++ COURSE");
    printHeader("МОДУЛЬ 5: ФУНКЦИИ");
    return 0;
}`,
        explanationLines: [
          { line: 'void printHeader(...)', explanation: 'Тип void означает отсутствие возвращаемого значения.' },
        ],
        output: `==============================\n   ILMHONA C++ COURSE\n==============================\n==============================\n   МОДУЛЬ 5: ФУНКЦИИ\n==============================`,
        whyItWorks: 'Процедура инкапсулирует форматирование вывода.',
      },
      {
        id: 'ex-13-3',
        title: 'Пример 3. Логическая функция-предикат isEven',
        description: 'Функция возвращает bool: истину, если число четное.',
        code: `#include <iostream>

bool isEven(int n) {
    return (n % 2 == 0);
}

int main() {
    std::cout << std::boolalpha;
    std::cout << "4 четное? " << isEven(4) << std::endl;
    std::cout << "7 четное? " << isEven(7) << std::endl;

    if (isEven(12)) {
        std::cout << "Число 12 успешно прошло проверку!" << std::endl;
    }

    return 0;
}`,
        explanationLines: [
          { line: 'return (n % 2 == 0);', explanation: 'Результат сравнения (true или false) напрямую возвращается вызывающему коду.' },
        ],
        output: `4 четное? true\n7 четное? false\nЧисло 12 успешно прошло проверку!`,
        whyItWorks: 'Функции-предикаты делают условия if максимально выразительными и похожими на естественный язык.',
      },
      {
        id: 'ex-13-4',
        title: 'Пример 4. Функция поиска максимума из трех чисел',
        description: 'Поэтапное сравнение аргументов.',
        code: `#include <iostream>

int maxOfThree(int a, int b, int c) {
    int maxVal = a;
    if (b > maxVal) maxVal = b;
    if (c > maxVal) maxVal = c;
    return maxVal;
}

int main() {
    std::cout << "Максимум из (10, 45, 23): " << maxOfThree(10, 45, 23) << std::endl;
    std::cout << "Максимум из (-5, -1, -9): " << maxOfThree(-5, -1, -9) << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'return maxVal;', explanation: 'Возврат найденного наибольшего числа.' },
        ],
        output: `Максимум из (10, 45, 23): 45\nМаксимум из (-5, -1, -9): -1`,
        whyItWorks: 'Алгоритм надежно работает как с положительными, так и с отрицательными числами.',
      },
      {
        id: 'ex-13-5',
        title: 'Пример 5. Прототипы функций и разделение объявления от реализации',
        description: 'Чистый стиль оформления исходного файла C++.',
        code: `#include <iostream>

// Прототипы
double calculatePerimeter(double w, double h);
double calculateArea(double w, double h);

int main() {
    double w = 5.0, h = 3.0;
    std::cout << "Периметр: " << calculatePerimeter(w, h) << std::endl;
    std::cout << "Площадь: " << calculateArea(w, h) << std::endl;
    return 0;
}

// Реализации функций
double calculatePerimeter(double w, double h) {
    return 2.0 * (w + h);
}

double calculateArea(double w, double h) {
    return w * h;
}
`,
        explanationLines: [
          { line: 'double calculatePerimeter(...);', explanation: 'Предварительное объявление сигнатуры для компилятора.' },
        ],
        output: `Периметр: 16\nПлощадь: 15`,
        whyItWorks: 'Прототипы дают компилятору информацию о типах аргументов до того, как встретится вызов функции.',
      },
    ],
    practiceTasks: [
      {
        id: 't-13-1',
        difficulty: 'EASY',
        title: 'Задача 13.1: Функция удвоения числа',
        description: 'Напишите функцию `int doubleNumber(int x)`, которая принимает число и возвращает его удвоенное значение.',
        inputFormat: 'Одно целое число.',
        outputFormat: 'Удвоенное число.',
        sampleCases: [{ input: '15', output: '30' }],
        starterCode: `#include <iostream>\n\nint doubleNumber(int x) {\n    // Ваш код\n}\n\nint main() {\n    int n;\n    std::cin >> n;\n    std::cout << doubleNumber(n) << std::endl;\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n\nint doubleNumber(int x) {\n    return x * 2;\n}\n\nint main() {\n    int n;\n    std::cin >> n;\n    std::cout << doubleNumber(n) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '15', expectedOutput: '30', isHidden: false },
          { input: '-4', expectedOutput: '-8', isHidden: false },
        ],
      },
      {
        id: 't-13-2',
        difficulty: 'EASY',
        title: 'Задача 13.2: Функция вычисления куба числа',
        description: 'Напишите функцию `long long cube(int x)`, возвращающую куб числа x (x * x * x).',
        inputFormat: 'Число x.',
        outputFormat: 'Куб числа.',
        sampleCases: [{ input: '3', output: '27' }, { input: '5', output: '125' }],
        starterCode: `#include <iostream>\n\nlong long cube(int x) {\n    return 1LL * x * x * x;\n}\n\nint main() {\n    int n;\n    std::cin >> n;\n    std::cout << cube(n) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '3', expectedOutput: '27', isHidden: false },
          { input: '5', expectedOutput: '125', isHidden: false },
        ],
      },
      {
        id: 't-13-3',
        difficulty: 'EASY',
        title: 'Задача 13.3: Функция проверки на положительность',
        description: 'Напишите функцию `bool isPositive(int x)`, которая возвращает true, если x > 0, и false иначе.',
        inputFormat: 'Число x.',
        outputFormat: '`1` или `0`.',
        sampleCases: [{ input: '10', output: '1' }, { input: '-5', output: '0' }],
        starterCode: `#include <iostream>\n\nbool isPositive(int x) {\n    return x > 0;\n}\n\nint main() {\n    int n;\n    std::cin >> n;\n    std::cout << isPositive(n) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '10', expectedOutput: '1', isHidden: false },
          { input: '-5', expectedOutput: '0', isHidden: false },
        ],
      },
      {
        id: 't-13-4',
        difficulty: 'MEDIUM',
        title: 'Задача 13.4: Функция нахождения минимума из двух чисел',
        description: 'Напишите функцию `int minOfTwo(int a, int b)`, возвращающую меньшее из чисел.',
        inputFormat: 'Два числа.',
        outputFormat: 'Минимум.',
        sampleCases: [{ input: '10 4', output: '4' }, { input: '-2 -8', output: '-8' }],
        starterCode: `#include <iostream>\n\nint minOfTwo(int a, int b) {\n    return (a < b) ? a : b;\n}\n\nint main() {\n    int a, b;\n    std::cin >> a >> b;\n    std::cout << minOfTwo(a, b) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '10 4', expectedOutput: '4', isHidden: false },
          { input: '-2 -8', expectedOutput: '-8', isHidden: false },
        ],
      },
      {
        id: 't-13-5',
        difficulty: 'MEDIUM',
        title: 'Задача 13.5: Функция возведения в степень power(base, exp)',
        description: 'Напишите функцию `long long power(int base, int exp)`, вычисляющую base в степени exp с помощью цикла.',
        inputFormat: 'Числа base и exp (exp >= 0).',
        outputFormat: 'base^exp.',
        sampleCases: [{ input: '2 5', output: '32' }, { input: '3 3', output: '27' }],
        starterCode: `#include <iostream>\n\nlong long power(int base, int exp) {\n    long long res = 1;\n    for (int i = 0; i < exp; i++) res *= base;\n    return res;\n}\n\nint main() {\n    int b, e;\n    std::cin >> b >> e;\n    std::cout << power(b, e) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '2 5', expectedOutput: '32', isHidden: false },
          { input: '3 3', expectedOutput: '27', isHidden: false },
          { input: '5 0', expectedOutput: '1', isHidden: true },
        ],
      },
      {
        id: 't-13-6',
        difficulty: 'MEDIUM',
        title: 'Задача 13.6: Функция подсчета суммы цифр числа',
        description: 'Оформите подсчет суммы цифр в отдельную функцию `int sumOfDigits(int n)`.',
        inputFormat: 'Натуральное число N.',
        outputFormat: 'Сумма цифр.',
        sampleCases: [{ input: '482', output: '14' }],
        starterCode: `#include <iostream>\n\nint sumOfDigits(int n) {\n    int sum = 0;\n    while (n > 0) {\n        sum += n % 10;\n        n /= 10;\n    }\n    return sum;\n}\n\nint main() {\n    int n;\n    std::cin >> n;\n    std::cout << sumOfDigits(n) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '482', expectedOutput: '14', isHidden: false },
          { input: '1005', expectedOutput: '6', isHidden: false },
        ],
      },
      {
        id: 't-13-7',
        difficulty: 'HARD',
        title: 'Задача 13.7: Функция проверки простоты числа isPrime',
        description: 'Напишите функцию `bool isPrime(int n)`, возвращающую true, если n простое (n >= 2), и false иначе.',
        inputFormat: 'Число N >= 2.',
        outputFormat: '`1` или `0`.',
        sampleCases: [{ input: '17', output: '1' }, { input: '21', output: '0' }],
        starterCode: `#include <iostream>\n\nbool isPrime(int n) {\n    if (n < 2) return false;\n    for (int i = 2; i * i <= n; i++) {\n        if (n % i == 0) return false;\n    }\n    return true;\n}\n\nint main() {\n    int n;\n    std::cin >> n;\n    std::cout << isPrime(n) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '17', expectedOutput: '1', isHidden: false },
          { input: '21', expectedOutput: '0', isHidden: false },
        ],
      },
      {
        id: 't-13-8',
        difficulty: 'HARD',
        title: 'Задача 13.8: Функция подсчета количества простых чисел в диапазоне',
        description: 'Используя готовую функцию `isPrime(x)`, напишите функцию `int countPrimes(int a, int b)`, которая считает количество простых чисел на отрезке от A до B включительно.',
        inputFormat: 'Два числа A и B (2 <= A <= B <= 1000).',
        outputFormat: 'Количество простых чисел.',
        sampleCases: [{ input: '10 20', output: '4' }],
        starterCode: `#include <iostream>\n\nbool isPrime(int n) {\n    if (n < 2) return false;\n    for (int i = 2; i * i <= n; i++) {\n        if (n % i == 0) return false;\n    }\n    return true;\n}\n\nint countPrimes(int a, int b) {\n    int count = 0;\n    for (int i = a; i <= b; i++) {\n        if (isPrime(i)) count++;\n    }\n    return count;\n}\n\nint main() {\n    int a, b;\n    std::cin >> a >> b;\n    std::cout << countPrimes(a, b) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '10 20', expectedOutput: '4', isHidden: false },
          { input: '2 10', expectedOutput: '4', isHidden: false },
        ],
      },
    ],
    quiz: [
      {
        question: 'Что означает принцип DRY в разработке программного обеспечения?',
        options: [
          'Don\'t Repeat Yourself — избегай повторения одного и того же кода',
          'Data Recovery Yield',
          'Direct RAM Yield',
          'Do Run Yesterday',
        ],
        correctIndex: 0,
        explanation: 'DRY призывает выносить повторяющуюся логику в отдельные переиспользуемые функции.',
      },
      {
        question: 'Что возвращает функция с типом void?',
        options: [
          'Она не возвращает никакого значения',
          'Число 0',
          'Пустую строку ""',
          'Указатель на память',
        ],
        correctIndex: 0,
        explanation: 'Ключевое слово void указывает на отсутствие возвращаемого значения.',
      },
      {
        question: 'Что произойдет при вызове оператора return внутри функции?',
        options: [
          'Функция немедленно прекратит работу и вернет значение вызывающей строке',
          'Функция перезапустится с начала',
          'Программа закроется',
          'Выведется сообщение на экран',
        ],
        correctIndex: 0,
        explanation: 'return осуществляет возврат управления и результата в точку вызова.',
      },
      {
        question: 'Зачем нужны прототипы функций в C++?',
        options: [
          'Чтобы уведомить компилятор о существовании функции до ее фактической реализации',
          'Чтобы программа занимала меньше места на диске',
          'Чтобы код работал без компилятора',
          'Они обязательны только в Windows',
        ],
        correctIndex: 0,
        explanation: 'Прототип объявляет имя, параметры и тип возврата, позволяя вызывать функцию выше по коду.',
      },
      {
        question: 'Может ли функция вызывать другие функции?',
        options: [
          'Да, конечно. Программа строится из цепочки вызовов функций',
          'Нет, функции могут вызываться только из main',
          'Только если они находятся в одном заголовочном файле',
          'Не более 3 вложений',
        ],
        correctIndex: 0,
        explanation: 'Функции могут свободно вызывать друг друга и декомпозировать сложные задачи.',
      },
      {
        question: 'Что происходит с локальными переменными функции после выхода по return?',
        options: [
          'Они автоматически уничтожаются, а их память в стеке освобождается',
          'Они сохраняются до выключения компьютера',
          'Они переходят в функцию main',
          'Они записываются в файл на диск',
        ],
        correctIndex: 0,
        explanation: 'Локальные переменные живут на стеке вызовов только во время работы самой функции.',
      },
      {
        question: 'Как называется часть объявления функции: int calculate(double x, int y)?',
        options: ['Сигнатура (заголовок) функции', 'Тело функции', 'Интерфейс класса', 'Оператор'],
        correctIndex: 0,
        explanation: 'Сигнатура определяет тип возврата, идентификатор и список принимаемых аргументов.',
      },
      {
        question: 'Можно ли использовать оператор return; без аргументов внутри функции типа void?',
        options: [
          'Да, для досрочного завершения работы void-функции',
          'Нет, в void оператор return категорически запрещен',
          'Только если передать 0: return 0;',
          'Только внутри цикла',
        ],
        correctIndex: 0,
        explanation: 'return; в void-функции служит командой немедленного выхода.',
      },
      {
        question: 'Сколько значений может одновременно вернуть стандартный оператор return в C++?',
        options: [
          'Ровно одно значение заявленного типа',
          'Сколько угодно через запятую',
          'До 10 значений',
          'Не менее двух',
        ],
        correctIndex: 0,
        explanation: 'return возвращает строго один объект (число, структуру, объект).',
      },
      {
        question: 'Что будет, если вызвать функцию: int f() { int x = 5; } без return?',
        options: [
          'Неопределенное поведение (Undefined Behavior), компилятор вернет случайное число',
          'Функция автоматически вернет 5',
          'Функция вернет 0',
          'Произойдет форматирование диска',
        ],
        correctIndex: 0,
        explanation: 'Невозврат значения из non-void функции — это опасное Undefined Behavior.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 13.1: Калькулятор геометрических площадей',
        difficulty: 'Базовый',
        description: 'Напишите три функции: `areaRectangle(w, h)`, `areaSquare(a)`, `areaCircle(r)`. Проверьте их вызов в main.',
        inputFormat: 'Нет ввода.',
        outputFormat: 'Вывод трех площадей.',
        sample: 'Площади посчитаны.',
      },
      {
        title: 'ДЗ 13.2: Функция реверса числа',
        difficulty: 'Средний',
        description: 'Напишите функцию `int reverseNumber(int n)`, которая переворачивает цифры числа задом наперед и возвращает результат.',
        inputFormat: 'Число N.',
        outputFormat: 'Развернутое число.',
        sample: '4321',
      },
      {
        title: 'ДЗ 13.3: Проверка на палиндром через функцию',
        difficulty: 'Повышенный',
        description: 'Напишите функцию `bool isPalindrome(int n)`, которая вызывает `reverseNumber(n)` и проверяет равенство `n == reverseNumber(n)`.',
        inputFormat: 'Число N.',
        outputFormat: '`1` или `0`.',
        sample: '1',
      },
    ],
    summary: {
      takeaways: [
        'Функция объединяет логику в изолированный блок и предотвращает дублирование кода (DRY).',
        'Функция имеет возвращаемый тип, имя и список входных параметров.',
        'Если функция ничего не возвращает, ее тип — void.',
        'Прототипы функций позволяют объявлять интерфейсы в начале файла.',
      ],
      keyConstructs: [
        { construct: 'int func(int a)', syntax: 'int sum(int a, int b) { return a + b; }', description: 'Функция с возвратом значения' },
        { construct: 'void func()', syntax: 'void print() { ... }', description: 'Функция без возвращаемого значения' },
        { construct: 'Прототип', syntax: 'double area(double r);', description: 'Предварительное объявление' },
      ],
      skillsChecklist: [
        'Умею создавать собственные функции с параметрами и возвращаемым значением.',
        'Понимаю назначение функций void.',
        'Умею использовать прототипы для правильной структуры проекта.',
      ],
    },
  },

  // --- УРОК 14 ---
  {
    lessonNum: 14,
    weekIndex: 4,
    title: 'Урок 14. Способы передачи аргументов: по значению и по ссылке',
    shortDesc: 'Pass-by-value vs Pass-by-reference (&). Константные ссылки (const &), экономия памяти и функция swap.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Как параметры передаются в функцию по умолчанию (копирование по значению).',
        'Что такое ссылка (reference `&`) в C++ и как она создает псевдоним переменной.',
        'Передача по ссылке (Pass-by-Reference): изменение оригинальных данных внутри функции.',
        'Классическая функция swap(a, b) для обмена значений двух переменных.',
        'Константные ссылки (const &): максимальная скорость работы со строками и структурами без копирования.',
      ],
      skills: [
        'Использование ссылок для возврата нескольких результатов из функции.',
        'Написание эффективных функций, не копирующих тяжелые строки.',
        'Устранение багов, связанных со случайным изменением оригинальных данных.',
      ],
      competencies: [
        'Глубокое понимание модели оперативной памяти C++ (стек, адреса, псевдонимы).',
        'Профессиональный подход к оптимизации производительности.',
      ],
    },
    theorySections: [
      {
        id: 'sec-14-pass-by-value',
        title: '1. Передача по значению (Pass-by-Value)',
        content: `По умолчанию в C++ все аргументы передаются в функцию **по значению (by value)**.
Это означает, что создается **точная копия** переданных данных:
\`\`\`cpp
void increment(int x) {
    x++; // Меняется только копия x!
}
int main() {
    int num = 10;
    increment(num);
    std::cout << num; // Выведет 10! Оригинал не изменился!
}
\`\`\`
Плюсы: функция изолирована и не может случайно повредить оригинальные данные.
Минусы: копирование тяжелых объектов (например, длинных строк) тратит много времени и памяти.`,
      },
      {
        id: 'sec-14-pass-by-ref',
        title: '2. Ссылки и передача по ссылке (Pass-by-Reference)',
        content: `**Ссылка (\`&\`)** — это другое имя (псевдоним, alias) уже существующей переменной. Она не создает копию, а указывает прямо на ту же самую ячейку памяти!

\`\`\`cpp
void makeDouble(int &x) { // Символ & означает ссылку!
    x *= 2; // Меняется НАСТОЯЩИЙ оригинал!
}

int main() {
    int val = 15;
    makeDouble(val);
    std::cout << val; // Выведет 30!
}
\`\`\``,
      },
      {
        id: 'sec-14-swap-example',
        title: '3. Канонический пример: функция swap(a, b)',
        content: `Классическая задача: поменять местами значения переменных \`a\` и \`b\`.
Без ссылок функция бессильна:
\`\`\`cpp
void swap(int &a, int &b) {
    int temp = a;
    a = b;
    b = temp;
}
\`\`\`
Поскольку аргументы переданы по ссылке \`&\`, переменные в \`main()\` действительно обменяются значениями!`,
      },
      {
        id: 'sec-14-const-ref',
        title: '4. Константные ссылки (const &) — стандарт индустрии',
        content: `Что делать, если мы передаем длинную строку \`std::string\` (например, текст на 50 страниц) и хотим:
1. Не копировать ее (для скорости).
2. Гарантировать, что функция случайно не изменит текст?

Для этого используется **константная ссылка \`const std::string &\`**:
\`\`\`cpp
void printBigText(const std::string &text) {
    // Копирование не происходит (скорость максимальна!)
    // text += "баг"; // ОШИБКА: const запрещает модификацию!
    std::cout << text << std::endl;
}
\`\`\`
💡 Это главное золотое правило современного C++: легкие типы (\`int\`, \`double\`, \`char\`, \`bool\`) передают по значению, а тяжелые (\`string\`, структуры, векторы) — по константной ссылке!`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Забытый символ & в функции swap',
        badCode: `void swap(int a, int b) { int t = a; a = b; b = t; } // Не работает вне функции!`,
        goodCode: `void swap(int &a, int &b) { int t = a; a = b; b = t; }`,
        explanation: 'Без знака & меняются только локальные копии параметров, а переменные вызывающего кода остаются нетронутыми.',
      },
      {
        title: 'Попытка передать литерал по неконстантной ссылке',
        badCode: `void modify(int &x); ... modify(10); // ОШИБКА: число 10 — константа, у нее нет переменной!`,
        goodCode: `void view(const int &x); ... view(10); // ПРАВИЛЬНО с const`,
        explanation: 'Неконстантная ссылка обязана связываться с существующей изменяемой переменной.',
      },
    ],
    teacherTips: [
      'Передавайте int, double, char, bool просто по значению (int x), а строки std::string — всегда по const std::string &s.',
      'Ссылки в C++ обязаны быть инициализированы при создании и не могут быть перенаправлены на другую ячейку.',
    ],
    examples: [
      {
        id: 'ex-14-1',
        title: 'Пример 1. Сравнение передачи по значению и по ссылке',
        description: 'Наглядный эксперимент: как символ & влияет на изменение переменной.',
        code: `#include <iostream>

void byValue(int x) {
    x += 100;
}

void byReference(int &x) {
    x += 100;
}

int main() {
    int a = 5;
    byValue(a);
    std::cout << "После byValue: " << a << std::endl; // 5

    byReference(a);
    std::cout << "После byReference: " << a << std::endl; // 105

    return 0;
}`,
        explanationLines: [
          { line: 'void byValue(int x)', explanation: 'x — отдельная копия. Изменение x не трогает a.' },
          { line: 'void byReference(int &x)', explanation: 'x — псевдоним a. Изменение x меняет значение a напрямую.' },
        ],
        output: `После byValue: 5\nПосле byReference: 105`,
        whyItWorks: 'Ссылка & связывается с ячейкой памяти переменной a в стеке main().',
      },
      {
        id: 'ex-14-2',
        title: 'Пример 2. Полноценная функция swap(a, b)',
        description: 'Обмен значений двух переменных в памяти.',
        code: `#include <iostream>

void mySwap(int &x, int &y) {
    int temp = x;
    x = y;
    y = temp;
}

int main() {
    int first = 10, second = 20;

    std::cout << "До обмена: " << first << " и " << second << std::endl;
    mySwap(first, second);
    std::cout << "После обмена: " << first << " и " << second << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'mySwap(first, second)', explanation: 'Ссылки x и y привязываются к first и second.' },
        ],
        output: `До обмена: 10 и 20\nПосле обмена: 20 и 10`,
        whyItWorks: 'Значения в ячейках памяти first и second успешно перезаписаны через временную переменную temp.',
      },
      {
        id: 'ex-14-3',
        title: 'Пример 3. Возврат нескольких результатов из функции через ссылки',
        description: 'Как вернуть из функции сразу и частное, и остаток от деления.',
        code: `#include <iostream>

void divide(int a, int b, int &quotient, int &remainder) {
    quotient = a / b;
    remainder = a % b;
}

int main() {
    int q = 0, r = 0;
    divide(17, 5, q, r);

    std::cout << "17 / 5 = " << q << " (остаток " << r << ")" << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'int &quotient, int &remainder', explanation: 'Два выходных параметра функции, переданных по ссылке.' },
        ],
        output: '17 / 5 = 3 (остаток 2)',
        whyItWorks: 'Ссылки позволяют функции записывать результат в переменные вызывающей стороны.',
      },
      {
        id: 'ex-14-4',
        title: 'Пример 4. Эффективная работа со строками через const std::string&',
        description: 'Печать информации о строке без дорогостоящего дублирования памяти.',
        code: `#include <iostream>
#include <string>

void printStringInfo(const std::string &str) {
    std::cout << "Текст: " << str << "\\n";
    std::cout << "Длина: " << str.length() << " симв.\\n";
}

int main() {
    std::string message = "Добро пожаловать в образовательный центр Ilmhona!";
    printStringInfo(message);
    return 0;
}`,
        explanationLines: [
          { line: 'const std::string &str', explanation: 'Передача по ссылке без копирования, модификатор const защищает от изменений.' },
        ],
        output: `Текст: Добро пожаловать в образовательный центр Ilmhona!\nДлина: 49 симв.`,
        whyItWorks: 'Функция читает строку напрямую из памяти вызывающего кода.',
      },
      {
        id: 'ex-14-5',
        title: 'Пример 5. Нормализация диапазона чисел [min, max]',
        description: 'Функция упорядочивает два числа так, чтобы a <= b.',
        code: `#include <iostream>

void sortPair(int &a, int &b) {
    if (a > b) {
        int t = a; a = b; b = t;
    }
}

int main() {
    int x = 50, y = 12;
    sortPair(x, y);

    std::cout << "Упорядоченная пара: " << x << " <= " << y << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'sortPair(x, y)', explanation: 'Если первое число больше второго, они меняются местами.' },
        ],
        output: 'Упорядоченная пара: 12 <= 50',
        whyItWorks: 'Изменения сохраняются в оригинальных переменных.',
      },
    ],
    practiceTasks: [
      {
        id: 't-14-1',
        difficulty: 'EASY',
        title: 'Задача 14.1: Функция обнуления переменной reset(x)',
        description: 'Напишите функцию `void reset(int &x)`, которая обнуляет переданную ей переменную (`x = 0`).',
        inputFormat: 'Одно целое число.',
        outputFormat: '`0`.',
        sampleCases: [{ input: '42', output: '0' }],
        starterCode: `#include <iostream>\n\nvoid reset(int &x) {\n    // Ваш код\n}\n\nint main() {\n    int val;\n    std::cin >> val;\n    reset(val);\n    std::cout << val << std::endl;\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n\nvoid reset(int &x) {\n    x = 0;\n}\n\nint main() {\n    int val;\n    std::cin >> val;\n    reset(val);\n    std::cout << val << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '42', expectedOutput: '0', isHidden: false },
          { input: '-99', expectedOutput: '0', isHidden: false },
        ],
      },
      {
        id: 't-14-2',
        difficulty: 'EASY',
        title: 'Задача 14.2: Реализация функции swap',
        description: 'Реализуйте функцию `void mySwap(int &a, int &b)`, меняющую значения a и b местами.',
        inputFormat: 'Два целых числа.',
        outputFormat: 'Числа в обратном порядке.',
        sampleCases: [{ input: '10 20', output: '20 10' }],
        starterCode: `#include <iostream>\n\nvoid mySwap(int &a, int &b) {\n    // Ваш код\n}\n\nint main() {\n    int a, b;\n    std::cin >> a >> b;\n    mySwap(a, b);\n    std::cout << a << " " << b << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '10 20', expectedOutput: '20 10', isHidden: false },
          { input: '5 5', expectedOutput: '5 5', isHidden: false },
        ],
      },
      {
        id: 't-14-3',
        difficulty: 'EASY',
        title: 'Задача 14.3: Увеличение переменной на K',
        description: 'Напишите функцию `void addK(int &val, int k)`, которая прибавляет число k к переменной val.',
        inputFormat: 'Два числа: val и k.',
        outputFormat: 'Новое значение val.',
        sampleCases: [{ input: '15 5', output: '20' }],
        starterCode: `#include <iostream>\n\nvoid addK(int &val, int k) {\n    val += k;\n}\n\nint main() {\n    int v, k;\n    std::cin >> v >> k;\n    addK(v, k);\n    std::cout << v << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '15 5', expectedOutput: '20', isHidden: false },
          { input: '10 -3', expectedOutput: '7', isHidden: false },
        ],
      },
      {
        id: 't-14-4',
        difficulty: 'MEDIUM',
        title: 'Задача 14.4: Вычисление минимума и максимума одновременно',
        description: 'Напишите функцию `void findMinMax(int a, int b, int &minVal, int &maxVal)`, записывающую минимум и максимум в ссылки.',
        inputFormat: 'Два числа a и b.',
        outputFormat: '`Мин: [min] Макс: [max]`.',
        sampleCases: [{ input: '40 15', output: 'Мин: 15 Макс: 40' }],
        starterCode: `#include <iostream>\n\nvoid findMinMax(int a, int b, int &minVal, int &maxVal) {\n    if (a < b) { minVal = a; maxVal = b; }\n    else { minVal = b; maxVal = a; }\n}\n\nint main() {\n    int a, b, mn, mx;\n    std::cin >> a >> b;\n    findMinMax(a, b, mn, mx);\n    std::cout << "Мин: " << mn << " Макс: " << mx << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '40 15', expectedOutput: 'Мин: 15 Макс: 40', isHidden: false },
          { input: '-5 10', expectedOutput: 'Мин: -5 Макс: 10', isHidden: false },
        ],
      },
      {
        id: 't-14-5',
        difficulty: 'MEDIUM',
        title: 'Задача 14.5: Замена отрицательного числа на ноль clampPositive',
        description: 'Напишите функцию `void clampPositive(int &x)`, которая, если x < 0, делает x равным 0.',
        inputFormat: 'Одно число x.',
        outputFormat: 'Результат.',
        sampleCases: [{ input: '-15', output: '0' }, { input: '25', output: '25' }],
        starterCode: `#include <iostream>\n\nvoid clampPositive(int &x) {\n    if (x < 0) x = 0;\n}\n\nint main() {\n    int n;\n    std::cin >> n;\n    clampPositive(n);\n    std::cout << n << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '-15', expectedOutput: '0', isHidden: false },
          { input: '25', expectedOutput: '25', isHidden: false },
        ],
      },
      {
        id: 't-14-6',
        difficulty: 'MEDIUM',
        title: 'Задача 14.6: Циклический сдвиг трех переменных вправо (a -> b -> c -> a)',
        description: 'Напишите функцию `void rotateRight(int &a, int &b, int &c)`, которая сдвигает значения: в b записывается старое a, в c — старое b, а в a — старое c.',
        inputFormat: 'Три числа a, b, c.',
        outputFormat: 'Три числа после сдвига.',
        sampleCases: [{ input: '1 2 3', output: '3 1 2' }],
        starterCode: `#include <iostream>\n\nvoid rotateRight(int &a, int &b, int &c) {\n    int t = c;\n    c = b;\n    b = a;\n    a = t;\n}\n\nint main() {\n    int a, b, c;\n    std::cin >> a >> b >> c;\n    rotateRight(a, b, c);\n    std::cout << a << " " << b << " " << c << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '1 2 3', expectedOutput: '3 1 2', isHidden: false },
          { input: '10 20 30', expectedOutput: '30 10 20', isHidden: false },
        ],
      },
      {
        id: 't-14-7',
        difficulty: 'HARD',
        title: 'Задача 14.7: Сокращение дроби',
        description: 'Даны числитель и знаменатель дроби: `num` и `den`. Напишите функцию `void reduceFraction(int &num, int &den)`, которая находит НОД числителя и знаменателя и делит оба числа на этот НОД.',
        inputFormat: 'Два натуральных числа.',
        outputFormat: 'Сокращенные num и den через пробел.',
        sampleCases: [{ input: '12 16', output: '3 4' }, { input: '10 20', output: '1 2' }],
        starterCode: `#include <iostream>\n\nint gcd(int a, int b) {\n    while (b != 0) { int t = b; b = a % b; a = t; }\n    return a;\n}\n\nvoid reduceFraction(int &num, int &den) {\n    int g = gcd(num, den);\n    num /= g;\n    den /= g;\n}\n\nint main() {\n    int n, d;\n    std::cin >> n >> d;\n    reduceFraction(n, d);\n    std::cout << n << " " << d << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '12 16', expectedOutput: '3 4', isHidden: false },
          { input: '10 20', expectedOutput: '1 2', isHidden: false },
        ],
      },
      {
        id: 't-14-8',
        difficulty: 'HARD',
        title: 'Задача 14.8: Сортировка трех чисел по ссылкам sortThree',
        description: 'Напишите функцию `void sortThree(int &a, int &b, int &c)`, которая переставляет значения переменных так, чтобы выполнялось условие: `a <= b <= c`.',
        inputFormat: 'Три целых числа.',
        outputFormat: 'Числа в порядке неубывания через пробел.',
        sampleCases: [{ input: '30 10 20', output: '10 20 30' }, { input: '5 1 4', output: '1 4 5' }],
        starterCode: `#include <iostream>\n\nvoid sortThree(int &a, int &b, int &c) {\n    if (a > b) std::swap(a, b);\n    if (b > c) std::swap(b, c);\n    if (a > b) std::swap(a, b);\n}\n\nint main() {\n    int a, b, c;\n    std::cin >> a >> b >> c;\n    sortThree(a, b, c);\n    std::cout << a << " " << b << " " << c << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '30 10 20', expectedOutput: '10 20 30', isHidden: false },
          { input: '5 1 4', expectedOutput: '1 4 5', isHidden: false },
        ],
      },
    ],
    quiz: [
      {
        question: 'Что происходит при передаче параметра в функцию по значению (Pass-by-Value)?',
        options: [
          'Создается локальная копия переменной; изменения внутри функции не влияют на оригинал',
          'Передается ссылка на ячейку памяти',
          'Оригинал автоматически удаляется',
          'Программа падает с ошибкой',
        ],
        correctIndex: 0,
        explanation: 'При pass-by-value создается дубликат данных в стеке вызванной функции.',
      },
      {
        question: 'Какой символ указывает на передачу аргумента по ссылке в заголовке функции?',
        options: ['& (амперсанд)', '* (звездочка)', '$ (доллар)', '@ (собака)'],
        correctIndex: 0,
        explanation: 'Символ & после типа данных (например, int &x) обозначает ссылочный тип (reference).',
      },
      {
        question: 'Почему функция void swap(int a, int b) не поменяет местами переменные в main?',
        options: [
          'Потому что она оперирует локальными копиями параметров a и b',
          'Потому что функция void ничего не умеет делать',
          'В C++ запрещен обмен переменных',
          'Нужно использовать буквы x и y',
        ],
        correctIndex: 0,
        explanation: 'Без ссылок (&) функция меняет только изолированные копии.',
      },
      {
        question: 'Зачем строки передают по константной ссылке: const std::string &str?',
        options: [
          'Чтобы избежать дорогого копирования текста в памяти и защитить строку от изменений',
          'Чтобы перевести буквы в верхний регистр',
          'Это требование языка Си',
          'Для ускорения компиляции в 10 раз',
        ],
        correctIndex: 0,
        explanation: 'const & объединяет наивысшую скорость работы без аллокаций и строгую защиту данных.',
      },
      {
        question: 'Можно ли привязать неконстантную ссылку к литералу: void f(int &x); f(10);?',
        options: [
          'Нет, неконстантная ссылка требует lvalue (реальную именованную переменную)',
          'Да, компилятор сам создаст переменную',
          'Только в цикле',
          'Да, результат будет 10',
        ],
        correctIndex: 0,
        explanation: 'Числовой литерал 10 не имеет адреса в памяти переменной, поэтому привязка к int& запрещена.',
      },
      {
        question: 'Сколько байт памяти занимает создание ссылки на переменную?',
        options: [
          'Ссылка не создает копию данных; компилятор реализует ее как указатель на адрес (8 байт на x64)',
          'Столько же, сколько весит сама переменная',
          'Всегда 0 байт',
          '64 килобайта',
        ],
        correctIndex: 0,
        explanation: 'Ссылка является псевдонимом адреса и не копирует сам объект.',
      },
      {
        question: 'Как вернуть из функции сразу три различных значения без создания структур?',
        options: [
          'Передать три переменные по ссылке (&) в качестве аргументов функции',
          'Написать return a, b, c;',
          'Написать три функции return',
          'В C++ это технически невозможно',
        ],
        correctIndex: 0,
        explanation: 'Параметры-ссылки служат удобным механизмом выходных данных (out-parameters).',
      },
      {
        question: 'Что произойдет при вызове: void inc(int &x) { x++; } int val = 5; inc(val);?',
        options: [
          'val станет равен 6',
          'val останется равен 5',
          'Ошибка компиляции',
          'val станет равен 0',
        ],
        correctIndex: 0,
        explanation: 'Благодаря ссылке inc меняет значение переменной val напрямую.',
      },
      {
        question: 'Что делает модификатор const перед типом ссылки: void test(const int &x)?',
        options: [
          'Запрещает любые попытки изменить переменную x внутри тела функции',
          'Делает переменную глобальной',
          'Умножает x на 2',
          'Разрешает изменять x',
        ],
        correctIndex: 0,
        explanation: 'const блокирует операции записи, делая аргумент доступным только для чтения.',
      },
      {
        question: 'Какое правило выбора передачи аргументов принято в индустрии C++?',
        options: [
          'Примитивные типы (int, double, char, bool) — по значению; тяжелые объекты — по const &',
          'Всегда абсолютно всё передавать только по значению',
          'Всегда всё передавать только по ссылке',
          'Случайным образом',
        ],
        correctIndex: 0,
        explanation: 'Базовые типы помещаются в регистры процессора, а объекты эффективнее передавать по const&.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 14.1: Функция удвоения двух переменных',
        difficulty: 'Базовый',
        description: 'Напишите функцию `void doubleBoth(int &a, int &b)`, удваивающую обе переданные переменные.',
        inputFormat: 'Два числа.',
        outputFormat: 'Удвоенные числа.',
        sample: '20 40',
      },
      {
        title: 'ДЗ 14.2: Функция нормализации угла в градусах',
        difficulty: 'Средний',
        description: 'Угол задан целым числом `angle`. Напишите функцию `void normalizeAngle(int &angle)`, приводящую угол в диапазон `[0, 359]` с помощью формулы: `angle = (angle % 360 + 360) % 360`.',
        inputFormat: 'Угол (может быть отрицательным или > 360).',
        outputFormat: 'Нормализованный угол от 0 до 359.',
        sample: '45',
      },
      {
        title: 'ДЗ 14.3: Обмен трех значений по кругу',
        difficulty: 'Повышенный',
        description: 'Реализуйте функцию `void cyclicSwap(int &a, int &b, int &c)`, переставляющую значения `a -> b, b -> c, c -> a`.',
        inputFormat: 'Три числа.',
        outputFormat: 'Три числа после сдвига.',
        sample: '3 1 2',
      },
    ],
    summary: {
      takeaways: [
        'По умолчанию C++ копирует аргументы по значению (Pass-by-Value).',
        'Символ амперсанда & создает ссылку — псевдоним существующей переменной.',
        'Передача по ссылке позволяет функции напрямую модифицировать данные в main().',
        'Константная ссылка const Type & — лучший способ передачи строк и тяжелых структур.',
      ],
      keyConstructs: [
        { construct: 'Type &ref', syntax: 'void modify(int &x)', description: 'Передача по ссылке (модификация оригинала)' },
        { construct: 'const Type &ref', syntax: 'void readOnly(const std::string &s)', description: 'Константная ссылка без копирования' },
        { construct: 'std::swap', syntax: 'std::swap(a, b);', description: 'Стандартная функция обмена двух значений' },
      ],
      skillsChecklist: [
        'Умею писать функцию swap и использовать ссылки для изменения переменных.',
        'Понимаю разницу между копированием и передачей ссылки.',
        'Использую const & для эффективной работы со строками.',
      ],
    },
  },

  // --- УРОК 15 ---
  {
    lessonNum: 15,
    weekIndex: 4,
    title: 'Урок 15. Области видимости и перегрузка функций',
    shortDesc: 'Scope (локальные и глобальные переменные), время жизни, затенение имен (Shadowing). Перегрузка функций (Overloading).',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Что такое область видимости (Scope) переменной и время ее жизни (Lifetime).',
        'Локальные переменные блоков {}, аргументы функций и глобальные переменные.',
        'Опасность глобальных переменных (Side Effects) и почему их избегают в чистом коде.',
        'Затенение имен (Variable Shadowing) и оператор разрешения области видимости ::.',
        'Перегрузка функций (Function Overloading): одинаковые имена с разными параметрами.',
      ],
      skills: [
        'Создание функций с одинаковым именем для разных типов данных (int, double, string).',
        'Управление временем жизни объектов в стековой памяти.',
        'Предотвращение конфликтов имен в кодовой базе.',
      ],
      competencies: [
        'Чистая архитектура изоляции данных (Encapsulation).',
        'Понимание статического полиморфизма в C++.',
      ],
    },
    theorySections: [
      {
        id: 'sec-15-scope',
        title: '1. Область видимости (Scope) и время жизни',
        content: `**Область видимости (Scope)** — это зона программы, где переменная доступна по своему имени.

В C++ область видимости ограничивается **фигурными скобками \`{}\`**:
- **Локальные переменные**: объявляются внутри функции или блока \`{}\`. Создаются в момент входа в блок и **автоматически уничтожаются** при выходе из него.
- **Глобальные переменные**: объявляются вне любых функций в начале файла. Доступны из любой точки программы от старта до завершения.`,
      },
      {
        id: 'sec-15-global-danger',
        title: '2. Почему глобальные переменные — зло?',
        content: `Новички часто пытаются делать все переменные глобальными, чтобы «не передавать их в параметры». Это грубейшая архитектурная ошибка:
- Любая функция может незаметно изменить глобальную переменную (побочный эффект / Side Effect).
- Программу становится невозможно тестировать по частям.
- В многопоточных программах возникают катастрофические гонки данных (Race Conditions).

💡 **Правило**: Всегда ограничивайте область видимости переменной минимально необходимым блоком!`,
      },
      {
        id: 'sec-15-overloading',
        title: '3. Перегрузка функций (Function Overloading)',
        content: `В C++ можно объявлять **несколько функций с одинаковым именем**, если у них **различается список параметров** (по количеству или типам аргументов):

\`\`\`cpp
int multiply(int a, int b) {
    return a * b;
}

double multiply(double a, double b) {
    return a * b;
}

int multiply(int a, int b, int c) {
    return a * b * c;
}
\`\`\`
Компилятор сам выбирает нужную версию функции на этапе компиляции, анализируя типы переданных аргументов.`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Перегрузка только по возвращаемому типу',
        badCode: `int getValue();\ndouble getValue(); // ОШИБКА КОМПИЛЯЦИИ: функции не различаются списком параметров!`,
        goodCode: `int getInt();\ndouble getDouble();`,
        explanation: 'Компилятор не может различить перегруженные функции только по типу возврата, если аргументы идентичны.',
      },
      {
        title: 'Случайное затенение переменной (Shadowing)',
        badCode: `int x = 10;\nvoid test() {\n    int x = 20; // Внутренний x скрыл внешний x!\n}`,
        goodCode: `int globalX = 10;\nvoid test() {\n    int localX = 20;\n}`,
        explanation: 'Одинаковые имена в родительском и дочернем блоках вызывают путаницу у разработчика.',
      },
    ],
    teacherTips: [
      'Используйте перегрузку функций для однотипных операций над разными типами (например, print(int), print(double), print(string)).',
      'Если вам действительно нужно обратиться к глобальной переменной при наличии локальной с тем же именем, используйте глобальный оператор области видимости ::x.',
    ],
    examples: [
      {
        id: 'ex-15-1',
        title: 'Пример 1. Локальные блоки видимости внутри функций',
        description: 'Жизненный цикл переменной внутри вложенного блока {}.',
        code: `#include <iostream>

int main() {
    int outer = 100;

    {
        int inner = 200;
        std::cout << "Внутри блока: outer = " << outer << ", inner = " << inner << std::endl;
    } // Переменная inner здесь уничтожается!

    // std::cout << inner; // ОШИБКА: identifier 'inner' is undefined

    std::cout << "Снаружи блока: outer = " << outer << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: '{ int inner = 200; }', explanation: 'Внутренний анонимный блок создает изолированную область видимости.' },
        ],
        output: `Внутри блока: outer = 100, inner = 200\nСнаружи блока: outer = 100`,
        whyItWorks: 'Память под inner освобождается сразу по достижении закрывающей фигурной скобки.',
      },
      {
        id: 'ex-15-2',
        title: 'Пример 2. Перегрузка функции вывода print() для разных типов',
        description: 'Одна функция — множество реализаций для int, double, string.',
        code: `#include <iostream>
#include <string>

void print(int val) {
    std::cout << "[Целое число]: " << val << std::endl;
}

void print(double val) {
    std::cout << "[Вещественное число]: " << val << std::endl;
}

void print(const std::string &val) {
    std::cout << "[Текстовая строка]: " << val << std::endl;
}

int main() {
    print(42);
    print(3.1415);
    print(std::string("Ilmhona"));

    return 0;
}`,
        explanationLines: [
          { line: 'void print(int val)', explanation: 'Версия для целочисленных аргументов.' },
          { line: 'void print(double val)', explanation: 'Версия для дробных чисел.' },
          { line: 'void print(const std::string &val)', explanation: 'Версия для строк.' },
        ],
        output: `[Целое число]: 42\n[Вещественное число]: 3.1415\n[Текстовая строка]: Ilmhona`,
        whyItWorks: 'C++ использует механизм Name Mangling, сопоставляя тип аргумента с сигнатурой.',
      },
      {
        id: 'ex-15-3',
        title: 'Пример 3. Перегрузка функции сложения add(a, b) и add(a, b, c)',
        description: 'Перегрузка по количеству параметров.',
        code: `#include <iostream>

int add(int a, int b) {
    return a + b;
}

int add(int a, int b, int c) {
    return a + b + c;
}

int main() {
    std::cout << "Сумма двух: " << add(10, 20) << std::endl;
    std::cout << "Сумма трех: " << add(10, 20, 30) << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'add(10, 20, 30)', explanation: 'Вызывается трехпараметрическая версия функции.' },
        ],
        output: `Сумма двух: 30\nСумма трех: 60`,
        whyItWorks: 'Различное количество формальных параметров позволяет компилятору однозначно выбрать ветку.',
      },
      {
        id: 'ex-15-4',
        title: 'Пример 4. Разрешение конфликта затенения через оператор ::',
        description: 'Доступ к глобальной переменной, если ее скрыла локальная.',
        code: `#include <iostream>

int score = 500; // Глобальная переменная

int main() {
    int score = 10; // Локальная переменная затенела глобальную!

    std::cout << "Локальный счет: " << score << std::endl;
    std::cout << "Глобальный счет (через ::): " << ::score << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: '::score', explanation: 'Унарный оператор разрешения видимости обращается к глобальному пространству имен.' },
        ],
        output: `Локальный счет: 10\nГлобальный счет (через ::): 500`,
        whyItWorks: 'Префикс :: указывает компилятору искать имя в глобальном масштабе.',
      },
      {
        id: 'ex-15-5',
        title: 'Пример 5. Перегрузка функции maxVal для int и double',
        description: 'Универсальное нахождение максимума.',
        code: `#include <iostream>

int maxVal(int a, int b) {
    return (a > b) ? a : b;
}

double maxVal(double a, double b) {
    return (a > b) ? a : b;
}

int main() {
    std::cout << "Max int: " << maxVal(15, 27) << std::endl;
    std::cout << "Max double: " << maxVal(4.8, 4.2) << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'maxVal(4.8, 4.2)', explanation: 'Компилятор связывает вызов с double-версией.' },
        ],
        output: `Max int: 27\nMax double: 4.8`,
        whyItWorks: 'Перегрузка обеспечивает интуитивный интерфейс для работы с разными типами данных.',
      },
    ],
    practiceTasks: [
      {
        id: 't-15-1',
        difficulty: 'EASY',
        title: 'Задача 15.1: Перегрузка умножения multiply',
        description: 'Реализуйте две перегруженные функции: `int multiply(int a, int b)` и `double multiply(double a, double b)`.',
        inputFormat: 'Два вещественных числа double.',
        outputFormat: 'Их произведение.',
        sampleCases: [{ input: '2.5 4.0', output: '10' }],
        starterCode: `#include <iostream>\n\nint multiply(int a, int b) { return a * b; }\ndouble multiply(double a, double b) { return a * b; }\n\nint main() {\n    double a, b;\n    std::cin >> a >> b;\n    std::cout << multiply(a, b) << std::endl;\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n\nint multiply(int a, int b) { return a * b; }\ndouble multiply(double a, double b) { return a * b; }\n\nint main() {\n    double a, b;\n    std::cin >> a >> b;\n    std::cout << multiply(a, b) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '2.5 4.0', expectedOutput: '10', isHidden: false },
          { input: '3.0 1.5', expectedOutput: '4.5', isHidden: false },
        ],
      },
      {
        id: 't-15-2',
        difficulty: 'EASY',
        title: 'Задача 15.2: Перегрузка сложения строк и чисел',
        description: 'Реализуйте функцию `printDouble(int x)` (печатает 2*x) и `printDouble(std::string s)` (печатает строку дважды подряд: s+s).',
        inputFormat: 'Одно целое число x.',
        outputFormat: '2*x.',
        sampleCases: [{ input: '7', output: '14' }],
        starterCode: `#include <iostream>\n#include <string>\n\nvoid printDouble(int x) { std::cout << x * 2 << std::endl; }\nvoid printDouble(const std::string &s) { std::cout << s + s << std::endl; }\n\nint main() {\n    int n;\n    std::cin >> n;\n    printDouble(n);\n    return 0;\n}`,
        testCases: [
          { input: '7', expectedOutput: '14', isHidden: false },
          { input: '12', expectedOutput: '24', isHidden: false },
        ],
      },
      {
        id: 't-15-3',
        difficulty: 'EASY',
        title: 'Задача 15.3: Перегрузка суммы двух и трех чисел',
        description: 'Реализуйте `sum(a, b)` и `sum(a, b, c)`. Считайте 3 числа и выведите результат `sum(a, b, c)`.',
        inputFormat: 'Три числа.',
        outputFormat: 'Сумма трех чисел.',
        sampleCases: [{ input: '10 20 30', output: '60' }],
        starterCode: `#include <iostream>\n\nint sum(int a, int b) { return a + b; }\nint sum(int a, int b, int c) { return a + b + c; }\n\nint main() {\n    int a, b, c;\n    std::cin >> a >> b >> c;\n    std::cout << sum(a, b, c) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '10 20 30', expectedOutput: '60', isHidden: false },
          { input: '5 5 5', expectedOutput: '15', isHidden: false },
        ],
      },
      {
        id: 't-15-4',
        difficulty: 'MEDIUM',
        title: 'Задача 15.4: Перегруженная функция нахождения среднего average',
        description: 'Реализуйте перегрузку функции `average`: для двух чисел `(a + b) / 2.0` и для трех чисел `(a + b + c) / 3.0`. Считайте 3 числа и выведите среднее трех.',
        inputFormat: 'Три числа double.',
        outputFormat: 'Среднее арифметическое.',
        sampleCases: [{ input: '3.0 6.0 9.0', output: '6' }],
        starterCode: `#include <iostream>\n\ndouble average(double a, double b) { return (a + b) / 2.0; }\ndouble average(double a, double b, double c) { return (a + b + c) / 3.0; }\n\nint main() {\n    double a, b, c;\n    std::cin >> a >> b >> c;\n    std::cout << average(a, b, c) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '3.0 6.0 9.0', expectedOutput: '6', isHidden: false },
          { input: '2.0 4.0 6.0', expectedOutput: '4', isHidden: false },
        ],
      },
      {
        id: 't-15-5',
        difficulty: 'MEDIUM',
        title: 'Задача 15.5: Модуль числа для int и double (myAbs)',
        description: 'Реализуйте перегруженную функцию `myAbs(int x)` и `myAbs(double x)`. Считайте вещественное число и выведите его модуль.',
        inputFormat: 'Число double.',
        outputFormat: 'Модуль числа.',
        sampleCases: [{ input: '-14.8', output: '14.8' }, { input: '5.2', output: '5.2' }],
        starterCode: `#include <iostream>\n\nint myAbs(int x) { return (x < 0) ? -x : x; }\ndouble myAbs(double x) { return (x < 0) ? -x : x; }\n\nint main() {\n    double d;\n    std::cin >> d;\n    std::cout << myAbs(d) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '-14.8', expectedOutput: '14.8', isHidden: false },
          { input: '5.2', expectedOutput: '5.2', isHidden: false },
        ],
      },
      {
        id: 't-15-6',
        difficulty: 'MEDIUM',
        title: 'Задача 15.6: Печать рамки вокруг строки или числа',
        description: 'Реализуйте `void boxed(int x)` (печатает `[ x ]`) и `void boxed(const std::string &s)` (печатает `[ s ]`). Считайте число n и вызовите `boxed(n)`.',
        inputFormat: 'Целое число.',
        outputFormat: '`[ x ]`.',
        sampleCases: [{ input: '42', output: '[ 42 ]' }],
        starterCode: `#include <iostream>\n#include <string>\n\nvoid boxed(int x) { std::cout << "[ " << x << " ]" << std::endl; }\nvoid boxed(const std::string &s) { std::cout << "[ " << s << " ]" << std::endl; }\n\nint main() {\n    int n;\n    std::cin >> n;\n    boxed(n);\n    return 0;\n}`,
        testCases: [
          { input: '42', expectedOutput: '[ 42 ]', isHidden: false },
          { input: '100', expectedOutput: '[ 100 ]', isHidden: false },
        ],
      },
      {
        id: 't-15-7',
        difficulty: 'HARD',
        title: 'Задача 15.7: Перегрузка функции minElement (2, 3 и 4 числа)',
        description: 'Реализуйте три перегрузки функции `minElement`: для двух чисел, для трех чисел и для четырех чисел. Считайте 4 числа и выведите минимум через 4-параметрическую версию.',
        inputFormat: 'Четыре целых числа.',
        outputFormat: 'Минимальное число.',
        sampleCases: [{ input: '15 4 82 2', output: '2' }],
        starterCode: `#include <iostream>\n\nint minElement(int a, int b) { return (a < b) ? a : b; }\nint minElement(int a, int b, int c) { return minElement(minElement(a, b), c); }\nint minElement(int a, int b, int c, int d) { return minElement(minElement(a, b, c), d); }\n\nint main() {\n    int a, b, c, d;\n    std::cin >> a >> b >> c >> d;\n    std::cout << minElement(a, b, c, d) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '15 4 82 2', expectedOutput: '2', isHidden: false },
          { input: '-1 -5 -2 -9', expectedOutput: '-9', isHidden: false },
        ],
      },
      {
        id: 't-15-8',
        difficulty: 'HARD',
        title: 'Задача 15.8: Имитация банковского счета с инкапсулированным балансом',
        description: 'Глобальная переменная `int currentBalance = 1000;`. Реализуйте две перегрузки: `void transaction(int deposit)` (пополнение баланса) и `void transaction(int withdraw, bool isWithdraw)` (снятие с баланса). Считайте сумму снятия W и вызовите `transaction(W, true)`. Выведите итоговый баланс.',
        inputFormat: 'Сумма снятия W.',
        outputFormat: 'Итоговый баланс.',
        sampleCases: [{ input: '350', output: '650' }],
        starterCode: `#include <iostream>\n\nint currentBalance = 1000;\n\nvoid transaction(int deposit) { currentBalance += deposit; }\nvoid transaction(int withdraw, bool isWithdraw) { if (isWithdraw) currentBalance -= withdraw; }\n\nint main() {\n    int w;\n    std::cin >> w;\n    transaction(w, true);\n    std::cout << currentBalance << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '350', expectedOutput: '650', isHidden: false },
          { input: '1000', expectedOutput: '0', isHidden: false },
        ],
      },
    ],
    quiz: [
      {
        question: 'Что определяет область видимости (Scope) переменной в C++?',
        options: [
          'Блок кода, ограниченный фигурными скобками {}, в котором она объявлена',
          'Размер жесткого диска',
          'Количество строк в файле',
          'Название операционной системы',
        ],
        correctIndex: 0,
        explanation: 'Область видимости локальной переменной простирается от точки объявления до ближайшей закрывающей скобки }.',
      },
      {
        question: 'Когда уничтожается локальная переменная, созданная внутри функции?',
        options: [
          'В момент завершения работы функции (выхода за закрывающую скобку })',
          'При закрытии всей программы',
          'Она никогда не уничтожается',
          'Когда закончится оперативная память',
        ],
        correctIndex: 0,
        explanation: 'Локальные переменные автоматически освобождаются со стека при выходе из скобок.',
      },
      {
        question: 'Что такое перегрузка функций (Function Overloading)?',
        options: [
          'Возможность создавать несколько функций с одинаковым именем, но разными списками параметров',
          'Ошибка зависания процессора от сложных вычислений',
          'Вызов функции внутри самой себя',
          'Удаление функции из памяти',
        ],
        correctIndex: 0,
        explanation: 'Перегрузка позволяет одной концепции (например, print или add) работать с разными типами данных.',
      },
      {
        question: 'Можно ли перегрузить функцию ТОЛЬКО по типу возвращаемого значения (например, int get() и double get())?',
        options: [
          'Нет, это вызовет ошибку компиляции (список параметров обязан различаться)',
          'Да, компилятор сам догадается по контексту',
          'Только в стандарте C++11',
          'Только если одна из них void',
        ],
        correctIndex: 0,
        explanation: 'Спецификация C++ требует различия в сигнатуре параметров для устранения двусмысленности.',
      },
      {
        question: 'Что такое затенение переменной (Variable Shadowing)?',
        options: [
          'Ситуация, когда локальная переменная во внутреннем блоке имеет то же имя, что и переменная во внешнем блоке, делая внешнюю невидимой',
          'Удаление переменной',
          'Защита паролем',
          'Шифрование данных',
        ],
        correctIndex: 0,
        explanation: 'Внутренняя переменная скрывает (затеняет) внешнюю одноименную переменную.',
      },
      {
        question: 'Как обратиться к глобальной переменной x, если ее затенила локальная переменная с тем же именем int x?',
        options: ['Использовать глобальный оператор ::x', 'Написать global.x', 'Написать super.x', 'Никак, она уничтожена'],
        correctIndex: 0,
        explanation: 'Унарный оператор разрешения области видимости ::x указывает на глобальный масштаб.',
      },
      {
        question: 'Почему в промышленном коде стараются не использовать глобальные переменные?',
        options: [
          'Они создают скрытые побочные эффекты и делают код трудным для отладки и тестирования',
          'Они запрещены стандартом C++',
          'Они замедляют запуск Windows',
          'Глобальные переменные занимают в 10 раз больше места',
        ],
        correctIndex: 0,
        explanation: 'Глобальные переменные разрушают модульность и создают неявные зависимости между функциями.',
      },
      {
        question: 'Как компилятор понимает, какую именно из перегруженных функций вызвать?',
        options: [
          'По типам и количеству фактических аргументов, переданных в точке вызова',
          'По первой попавшейся в файле',
          'Вызывает все одновременно',
          'Спрашивает пользователя',
        ],
        correctIndex: 0,
        explanation: 'На этапе компиляции происходит поиск наилучшего совпадения (Overload Resolution) по типам аргументов.',
      },
      {
        question: 'Где выделяется память под локальные переменные функции?',
        options: ['В стеке вызовов (Stack)', 'В динамической куче (Heap)', 'В реестре Windows', 'На жестком диске'],
        correctIndex: 0,
        explanation: 'Локальные переменные размещаются в стековом фрейме функции и очищаются мгновенно.',
      },
      {
        question: 'Будет ли работать код: void f(int a, double b) и void f(double a, int b)?',
        options: [
          'Да, порядок типов параметров различается, это корректная перегрузка',
          'Нет, имена параметров одинаковые',
          'Ошибка компилятора',
          'Только в Linux',
        ],
        correctIndex: 0,
        explanation: 'Списки типов (int, double) и (double, int) считаются принципиально разными сигнатурами.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 15.1: Перегрузка функции нахождения площади area',
        difficulty: 'Базовый',
        description: 'Реализуйте `area(int side)` (квадрат: side*side) и `area(int w, int h)` (прямоугольник: w*h).',
        inputFormat: 'Нет ввода.',
        outputFormat: 'Вывод двух площадей.',
        sample: 'Площади посчитаны.',
      },
      {
        title: 'ДЗ 15.2: Статический счетчик вызовов функции',
        difficulty: 'Средний',
        description: 'Используйте ключевое слово `static int count = 0;` внутри функции `void callCounter()`, чтобы функция считала, сколько раз ее вызвали за время работы программы.',
        inputFormat: 'Нет ввода.',
        outputFormat: '`Вызов №1`\n`Вызов №2`\n`Вызов №3`',
        sample: 'Вызов №1\nВызов №2\nВызов №3',
      },
      {
        title: 'ДЗ 15.3: Перегруженная функция приветствия',
        difficulty: 'Повышенный',
        description: 'Реализуйте `greet()` (выводит "Здравствуйте!"), `greet(name)` (выводит "Привет, [name]!") и `greet(name, times)` (выводит приветствие times раз).',
        inputFormat: 'Нет ввода.',
        outputFormat: 'Результаты вызова.',
        sample: 'Приветствия выведены.',
      },
    ],
    summary: {
      takeaways: [
        'Область видимости переменной определяется блоком фигурных скобок {}, в котором она создана.',
        'Локальные переменные живут на стеке и уничтожаются при выходе из блока.',
        'Глобальные переменные опасны возникновением побочных эффектов и запутыванием архитектуры.',
        'Перегрузка функций позволяет использовать одно имя для операций над разными типами и числом параметров.',
      ],
      keyConstructs: [
        { construct: '{ local scope }', syntax: '{ int x = 5; }', description: 'Локальная область видимости' },
        { construct: '::globalVar', syntax: 'std::cout << ::x;', description: 'Оператор разрешения области видимости' },
        { construct: 'Overloading', syntax: 'void f(int); void f(double);', description: 'Перегрузка функций' },
      ],
      skillsChecklist: [
        'Умею создавать перегруженные функции под разные типы.',
        'Понимаю время жизни локальных переменных на стеке.',
        'Умею избегать конфликтов имен и защищать код от ошибок затенения.',
      ],
    },
  },
];
