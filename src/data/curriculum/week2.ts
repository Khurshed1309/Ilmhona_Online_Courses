import { LessonData } from './types';

export const week2Lessons: LessonData[] = [
  // --- УРОК 4 ---
  {
    lessonNum: 4,
    weekIndex: 1,
    title: 'Урок 4. Память компьютера и числовые типы данных',
    shortDesc: 'Оперативная память (ОЗУ), биты и байты. Типы данных int, long long, float, double. Переполнение чисел.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Как устроена оперативная память (ОЗУ) и адресация ячеек.',
        'Что такое переменная: имя (идентификатор), тип, значение и адрес.',
        'Целочисленные типы: int (4 байта), long long (8 байт), диапазон значений.',
        'Числа с плавающей точкой: double (двойная точность) и float.',
        'Что такое переполнение памяти (Integer Overflow) и как его не допустить.',
      ],
      skills: [
        'Объявление и инициализация числовых переменных.',
        'Правильный подбор типа данных в зависимости от решаемой задачи.',
        'Понимание ограничений разрядности чисел в C++.',
      ],
      competencies: [
        'Бережное и осознанное отношение к расходу оперативной памяти.',
        'Умение рассчитывать вместимость числовых контейнеров.',
      ],
    },
    theorySections: [
      {
        id: 'sec-4-memory-bits',
        title: '1. Устройство памяти: биты, байты и переменные',
        content: `**Оперативная память (ОЗУ / RAM)** — это массив пронумерованных байтов. Каждый **байт** состоит из 8 **бит**, а каждый бит может хранить только \`0\` или \`1\`.

Когда мы создаем **переменную** в C++, мы выделяем именованную область памяти нужного размера:
\`\`\`cpp
int age = 20;
\`\`\`
У переменной есть 4 ключевых атрибута:
1. **Имя (идентификатор)**: например, \`age\`. Служит удобной меткой для программиста.
2. **Тип**: определяет, сколько байт выделится в памяти и как интерпретировать биты (например, \`int\` — 4 байта).
3. **Значение**: содержимое ячейки (например, \`20\`).
4. **Адрес в памяти**: шестнадцатеричный номер первого байта (например, \`0x7ffeefbff5ac\`).`,
      },
      {
        id: 'sec-4-int-types',
        title: '2. Целочисленные типы: int и long long',
        content: `В C++ для целых чисел используются:
- **\`int\` (integer)**:
  - Размер: 4 байта (32 бита).
  - Диапазон: от \`-2 147 483 648\` до \`+2 147 483 647\` (примерно от \`-2·10⁹\` до \`+2·10⁹\`).
  - Используется по умолчанию для счета предметов, дней, возрастов, индексов.
- **\`long long\`**:
  - Размер: 8 байт (64 бита).
  - Диапазон: от \`-9·10¹⁸\` до \`+9·10¹⁸\`.
  - Используется, когда числа могут превысить 2 миллиарда (население Земли, финансовые транзакции, факториалы). Литералы записываются с суффиксом \`LL\` (например, \`8000000000LL\`).`,
      },
      {
        id: 'sec-4-double-types',
        title: '3. Вещественные числа: float и double',
        content: `Для чисел с дробной частью (например, \`3.1415\`, \`-0.5\`) используются типы с плавающей точкой (Floating Point):
- **\`float\`**: 4 байта, точность около 6–7 значащих десятичных цифр.
- **\`double\`**: 8 байт, двойная точность (15–17 значащих цифр). В современном C++ **всегда рекомендуется использовать \`double\`** вместо \`float\`.

⚠️ **Важно**: Вещественные литералы в C++ пишутся через точку (\`3.14\`), а не через запятую (\`3,14\`).`,
      },
      {
        id: 'sec-4-overflow',
        title: '4. Переполнение целых чисел (Integer Overflow)',
        content: `Что произойдет, если к максимальному значению \`int\` (2 147 483 647) прибавить 1?
В памяти произойдет перенос старшего знакового бита, и число внезапно станет **отрицательным**: \`-2 147 483 648\`!

Это классическая ошибка новичков. Если ожидаются большие величины — используйте \`long long\`.`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Использование неинициализированной переменной («мусор в памяти»)',
        badCode: `int x;\nstd::cout << x; // Выведет случайное число: -858993460`,
        goodCode: `int x = 0;\nstd::cout << x; // Выведет 0`,
        explanation: 'В C++ при объявлении переменной память не очищается нулями. Там остается старый «мусор» предыдущих программ. Всегда инициализируйте переменные!',
      },
      {
        title: 'Запятая вместо точки в дробных числах',
        badCode: `double pi = 3,14; // ОШИБКА: запятая в C++ — это оператор перечисления!`,
        goodCode: `double pi = 3.14;`,
        explanation: 'Дробная часть отделяется исключительно точкой.',
      },
    ],
    teacherTips: [
      'Всегда инициализируйте переменные сразу при объявлении: int count = 0; double total = 0.0;',
      'Давайте переменным понятные английские имена: studentAge, totalPrice вместо a, b, x, y.',
    ],
    examples: [
      {
        id: 'ex-4-1',
        title: 'Пример 1. Объявление и инициализация int и double',
        description: 'Базовый пример создания переменных и вывода их значений.',
        code: `#include <iostream>

int main() {
    int studentsCount = 25;
    double averageScore = 4.85;

    std::cout << "Студентов в группе: " << studentsCount << std::endl;
    std::cout << "Средний балл: " << averageScore << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'int studentsCount = 25;', explanation: 'Выделяется 4 байта в стеке и записывается целое число 25.' },
          { line: 'double averageScore = 4.85;', explanation: 'Выделяется 8 байт для вещественного числа повышенной точности.' },
        ],
        output: `Студентов в группе: 25\nСредний балл: 4.85`,
        whyItWorks: 'Значения из ячеек памяти извлекаются по именам переменных и выводятся в консоль.',
      },
      {
        id: 'ex-4-2',
        title: 'Пример 2. Определение размера типов в байтах через sizeof',
        description: 'Оператор sizeof показывает реальный размер типа данных в вашей системе.',
        code: `#include <iostream>

int main() {
    std::cout << "Размер int: " << sizeof(int) << " байт" << std::endl;
    std::cout << "Размер long long: " << sizeof(long long) << " байт" << std::endl;
    std::cout << "Размер double: " << sizeof(double) << " байт" << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'sizeof(int)', explanation: 'Оператор C++, возвращающий размер типа в байтах на этапе компиляции.' },
        ],
        output: `Размер int: 4 байт\nРазмер long long: 8 байт\nРазмер double: 8 байт`,
        whyItWorks: 'Компилятор точно знает размерность каждой структуры данных для целевого процессора x86-64.',
      },
      {
        id: 'ex-4-3',
        title: 'Пример 3. Демонстрация работы с большими числами (long long)',
        description: 'Использование типа long long для подсчета населения Земли.',
        code: `#include <iostream>

int main() {
    // Число 8 миллиардов не помещается в обычный int!
    long long earthPopulation = 8045311447LL;

    std::cout << "Население планеты: " << earthPopulation << " человек" << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: '8045311447LL', explanation: 'Суффикс LL указывает компилятору, что константа имеет тип long long.' },
        ],
        output: 'Население планеты: 8045311447 человек',
        whyItWorks: '8 байт (64 бита) позволяют хранить целые числа до 9 квинтиллионов.',
      },
      {
        id: 'ex-4-4',
        title: 'Пример 4. Изменение значения переменной (переприсваивание)',
        description: 'Переменная может менять свое значение по ходу выполнения программы.',
        code: `#include <iostream>

int main() {
    int balance = 1000;
    std::cout << "Стартовый баланс: " << balance << std::endl;

    balance = balance + 500;
    std::cout << "Баланс после пополнения: " << balance << std::endl;

    balance = balance - 200;
    std::cout << "Баланс после списания: " << balance << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'balance = balance + 500;', explanation: 'Старое значение (1000) складывается с 500, и 1500 перезаписывается в ту же ячейку.' },
        ],
        output: `Стартовый баланс: 1000\nБаланс после пополнения: 1500\nБаланс после списания: 1300`,
        whyItWorks: 'Знак = в C++ означает оператор присваивания (записи нового значения), а не математическое равенство.',
      },
      {
        id: 'ex-4-5',
        title: 'Пример 5. Константы: ключевое слово const',
        description: 'Защита переменной от случайного изменения.',
        code: `#include <iostream>

int main() {
    const double PI = 3.1415926535;
    const int DAYS_IN_WEEK = 7;

    // PI = 3.0; // ОШИБКА КОМПИЛЯЦИИ: константу нельзя изменять!

    std::cout << "Значение PI: " << PI << std::endl;
    std::cout << "Дней в неделе: " << DAYS_IN_WEEK << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'const double PI', explanation: 'Модификатор const делает переменную неизменяемой (read-only).' },
        ],
        output: `Значение PI: 3.14159\nДней в неделе: 7`,
        whyItWorks: 'Компилятор отслеживает попытки модификации констант и предотвращает случайные ошибки в коде.',
      },
    ],
    practiceTasks: [
      {
        id: 't-4-1',
        difficulty: 'EASY',
        title: 'Задача 4.1: Периметр прямоугольника',
        description: 'Даны стороны прямоугольника: `int a = 12; int b = 8;`. Создайте переменную `perimeter`, вычислите его по формуле `2 * (a + b)` и выведите в формате: `Периметр: 40`.',
        inputFormat: 'Нет ввода.',
        outputFormat: '`Периметр: 40`',
        sampleCases: [{ input: '', output: 'Периметр: 40' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int a = 12;\n    int b = 8;\n    // Ваш код\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n\nint main() {\n    int a = 12;\n    int b = 8;\n    int perimeter = 2 * (a + b);\n    std::cout << "Периметр: " << perimeter << std::endl;\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: 'Периметр: 40', isHidden: false }],
      },
      {
        id: 't-4-2',
        difficulty: 'EASY',
        title: 'Задача 4.2: Площадь круга с double',
        description: 'Радиус круга `double r = 5.0;`, константа `const double PI = 3.14;`. Посчитайте площадь: `S = PI * r * r`. Выведите: `Площадь: 78.5`.',
        inputFormat: 'Нет ввода.',
        outputFormat: '`Площадь: 78.5`',
        sampleCases: [{ input: '', output: 'Площадь: 78.5' }],
        starterCode: `#include <iostream>\n\nint main() {\n    double r = 5.0;\n    const double PI = 3.14;\n    // Ваш код\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: 'Площадь: 78.5', isHidden: false }],
      },
      {
        id: 't-4-3',
        difficulty: 'EASY',
        title: 'Задача 4.3: Размен купюры',
        description: 'Купюра достоинством `int bill = 1000`. Покупка стоит `int cost = 340`. Выведите сумму сдачи в формате: `Сдача: 660`.',
        inputFormat: 'Нет ввода.',
        outputFormat: '`Сдача: 660`',
        sampleCases: [{ input: '', output: 'Сдача: 660' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int bill = 1000;\n    int cost = 340;\n    // Ваш код\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: 'Сдача: 660', isHidden: false }],
      },
      {
        id: 't-4-4',
        difficulty: 'MEDIUM',
        title: 'Задача 4.4: Перевод метров в сантиметры и миллиметры',
        description: 'Задана длина `double meters = 3.5;`. Выведите две строки:\n`Сантиметров: 350`\n`Миллиметров: 3500`',
        inputFormat: 'Нет ввода.',
        outputFormat: '2 строки с расчетом.',
        sampleCases: [{ input: '', output: `Сантиметров: 350\nМиллиметров: 3500` }],
        starterCode: `#include <iostream>\n\nint main() {\n    double meters = 3.5;\n    // Ваш код\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: `Сантиметров: 350\nМиллиметров: 3500`, isHidden: false }],
      },
      {
        id: 't-4-5',
        difficulty: 'MEDIUM',
        title: 'Задача 4.5: Световой год в километрах (long long)',
        description: 'Скорость света 300 000 км/с. В году 31 536 000 секунд. Вычислите расстояние светового года: `300000LL * 31536000LL`. Выведите: `Световой год: 9460800000000 км`.',
        inputFormat: 'Нет ввода.',
        outputFormat: '`Световой год: 9460800000000 км`',
        sampleCases: [{ input: '', output: 'Световой год: 9460800000000 км' }],
        starterCode: `#include <iostream>\n\nint main() {\n    // Используйте тип long long\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: 'Световой год: 9460800000000 км', isHidden: false }],
      },
      {
        id: 't-4-6',
        difficulty: 'MEDIUM',
        title: 'Задача 4.6: Среднее арифметическое трех оценок',
        description: 'Даны оценки: 5, 4, 3. Вычислите среднее арифметическое как число с плавающей точкой: `(5.0 + 4.0 + 3.0) / 3.0`. Выведите: `Средний балл: 4`.',
        inputFormat: 'Нет ввода.',
        outputFormat: '`Средний балл: 4`',
        sampleCases: [{ input: '', output: 'Средний балл: 4' }],
        starterCode: `#include <iostream>\n\nint main() {\n    // Ваш код\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: 'Средний балл: 4', isHidden: false }],
      },
      {
        id: 't-4-7',
        difficulty: 'HARD',
        title: 'Задача 4.7: Обмен значений двух переменных без третьей',
        description: 'Даны `int a = 10;` и `int b = 20;`. Поменяйте их значения местами с помощью математических операций сложения и вычитания. Выведите: `a = 20, b = 10`.',
        inputFormat: 'Нет ввода.',
        outputFormat: '`a = 20, b = 10`',
        sampleCases: [{ input: '', output: 'a = 20, b = 10' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int a = 10;\n    int b = 20;\n    // Поменяйте значения местами\n    std::cout << "a = " << a << ", b = " << b << std::endl;\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: 'a = 20, b = 10', isHidden: false }],
      },
      {
        id: 't-4-8',
        difficulty: 'HARD',
        title: 'Задача 4.8: Расчет массы воздуха в комнате',
        description: 'Длина комнаты 5.0 м, ширина 4.0 м, высота 3.0 м. Плотность воздуха 1.29 кг/м³. Объем V = a * b * c. Масса m = V * density. Выведите: `Масса воздуха: 77.4 кг`.',
        inputFormat: 'Нет ввода.',
        outputFormat: '`Масса воздуха: 77.4 кг`',
        sampleCases: [{ input: '', output: 'Масса воздуха: 77.4 кг' }],
        starterCode: `#include <iostream>\n\nint main() {\n    // Ваш код\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: 'Масса воздуха: 77.4 кг', isHidden: false }],
      },
    ],
    quiz: [
      {
        question: 'Сколько байт обычно занимает тип int в современных 64-битных системах?',
        options: ['4 байта (32 бита)', '1 байт', '2 байта', '16 байт'],
        correctIndex: 0,
        explanation: 'Тип int занимает 4 байта и хранит диапазон от -2 млрд до +2 млрд.',
      },
      {
        question: 'Какой тип данных лучше всего использовать для переменной с числом 5 000 000 000 (5 миллиардов)?',
        options: ['long long', 'int', 'short', 'char'],
        correctIndex: 0,
        explanation: '5 миллиардов превышает максимальное значение типа int (2.14 млрд), поэтому необходим 64-битный long long.',
      },
      {
        question: 'Что произойдет, если объявить переменную int x; и сразу вывести ее в cout без присвоения значения?',
        options: [
          'Будет выведен "мусор" (случайное число из памяти)',
          'Программа автоматически выведет 0',
          'Компьютер зависнет',
          'Компилятор сотрет файл',
        ],
        correctIndex: 0,
        explanation: 'В C++ локальные переменные не обнуляются автоматически, они содержат старые биты из ячейки памяти.',
      },
      {
        question: 'В чем ключевое отличие double от float?',
        options: [
          'double занимает 8 байт и имеет вдвое большую точность (15 знаков против 7 у float)',
          'double хранит только целые числа',
          'float быстрее в 100 раз',
          'double работает только с отрицательными числами',
        ],
        correctIndex: 0,
        explanation: 'double означает double precision (двойная точность) и занимает 8 байт.',
      },
      {
        question: 'Какое ключевое слово делает переменную неизменяемой (константой)?',
        options: ['const', 'static', 'final', 'immutable'],
        correctIndex: 0,
        explanation: 'Модификатор const защищает переменную от последующих модификаций.',
      },
      {
        question: 'Каким знаком в C++ отделяется дробная часть вещественного числа?',
        options: ['. (точкой)', ', (запятой)', '/ (слэшем)', ': (двоеточием)'],
        correctIndex: 0,
        explanation: 'В C++ стандартизирована американская десятичная точка (например 3.14).',
      },
      {
        question: 'Что такое sizeof в C++?',
        options: [
          'Встроенный оператор, возвращающий размер типа или переменной в байтах',
          'Функция измерения скорости процессора',
          'Команда изменения размера шрифта в терминале',
          'Имя библиотеки',
        ],
        correctIndex: 0,
        explanation: 'sizeof(type) вычисляется во время компиляции и возвращает объем занимаемой памяти в байтах.',
      },
      {
        question: 'Что означает суффикс LL в записи 10000000000LL?',
        options: [
          'Указание компилятору трактовать литерал как тип long long',
          'Умножение числа на 1000',
          'Low Level (низкий уровень)',
          'Признак ошибки',
        ],
        correctIndex: 0,
        explanation: 'Без суффикса LL большие числовые литералы могут быть ошибочно обрезаны до размера int.',
      },
      {
        question: 'Что произойдет при попытке изменить константу: const int X = 10; X = 20;?',
        options: [
          'Ошибка компиляции: assignment of read-only variable',
          'Значение изменится на 20',
          'Значение станет 30',
          'Программа упадет во время работы',
        ],
        correctIndex: 0,
        explanation: 'Компилятор жестко блокирует любое присваивание константным переменным.',
      },
      {
        question: 'Какой результат даст операция: int a = 5; a = a + 3; a = a * 2;?',
        options: ['16', '11', '10', '13'],
        correctIndex: 0,
        explanation: 'Сначала a = 5 + 3 = 8, затем a = 8 * 2 = 16.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 4.1: Расчет индекса массы тела (ИМТ)',
        difficulty: 'Базовый',
        description: 'Вес человека `double weight = 70.0;` кг, рост `double height = 1.75;` м. Формула ИМТ: `BMI = weight / (height * height)`. Выведите значение BMI.',
        inputFormat: 'Нет ввода.',
        outputFormat: 'Числовое значение ИМТ.',
        sample: '22.8571',
      },
      {
        title: 'ДЗ 4.2: Конвертер валюты',
        difficulty: 'Средний',
        description: 'Сумма в рублях `double rubles = 25000.0;`. Курс доллара `double rate = 92.5;`. Посчитайте эквивалент в долларах с точностью до центов: `rubles / rate`.',
        inputFormat: 'Нет ввода.',
        outputFormat: 'Значение в долларах.',
        sample: '270.27',
      },
      {
        title: 'ДЗ 4.3: Космический калькулятор расстояний',
        difficulty: 'Повышенный',
        description: 'Расстояние от Земли до Марса в среднем 225 000 000 км. Скорость ракеты 40 000 км/ч. Рассчитайте время полета в часах и днях (в сутках 24 часа).',
        inputFormat: 'Нет ввода.',
        outputFormat: '2 строки с расчетом времени в часах и сутках.',
        sample: 'Часов: 5625\nСуток: 234.375',
      },
    ],
    summary: {
      takeaways: [
        'Переменная — это именованная ячейка оперативной памяти с определенным типом.',
        'Для целых чисел используются int (до 2 млрд) и long long (до 9 квинтиллионов).',
        'Для дробных чисел всегда рекомендуется использовать тип double.',
        'Всегда инициализируйте переменные начальными значениями, чтобы избежать "мусора".',
        'Модификатор const защищает важные значения от непреднамеренной перезаписи.',
      ],
      keyConstructs: [
        { construct: 'int', syntax: 'int age = 18;', description: 'Целочисленный тип данных (4 байта)' },
        { construct: 'double', syntax: 'double price = 99.99;', description: 'Число с плавающей точкой двойной точности (8 байт)' },
        { construct: 'long long', syntax: 'long long stars = 10000000000LL;', description: '64-битное целое число для больших значений' },
        { construct: 'const', syntax: 'const double G = 9.81;', description: 'Ключевое слово для создания неизменяемой константы' },
      ],
      skillsChecklist: [
        'Умею выбирать между int, long long и double.',
        'Понимаю разницу между объявлением, инициализацией и присваиванием.',
        'Знаю, как предотвратить переполнение целых чисел.',
      ],
    },
  },

  // --- УРОК 5 ---
  {
    lessonNum: 5,
    weekIndex: 1,
    title: 'Урок 5. Текстовые и логические типы: char, string, bool',
    shortDesc: 'Одиночные символы char, таблица ASCII. Библиотека <string> и методы работы со строками. Логический тип bool.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Как компьютер хранит символы: кодировка ASCII и тип данных char (1 байт).',
        'Разницу между одинарными кавычками (\'A\') и двойными ("A").',
        'Строковый тип std::string из библиотеки <string>, конкатенация (+).',
        'Логический тип данных bool: значения true (1) и false (0).',
      ],
      skills: [
        'Работа с символьными кодами и арифметикой над символами.',
        'Склеивание и форматирование строк с помощью std::string.',
        'Использование булевых флагов для хранения логических состояний.',
      ],
      competencies: [
        'Понимание кодирования текстовой информации в двоичной системе.',
        'Готовность к созданию условий и ветвлений в программах.',
      ],
    },
    theorySections: [
      {
        id: 'sec-5-char-ascii',
        title: '1. Тип данных char и таблица символов ASCII',
        content: `Тип **\`char\` (character)** занимает ровно **1 байт (8 бит)** памяти и предназначен для хранения одного символа.

Компьютер не умеет хранить рисунки букв, он хранит только числа. Соответствие между символом и его числовым кодом задается стандартом **ASCII (American Standard Code for Information Interchange)**:
- Код \`'0'\` = 48, \`'1'\` = 49 ...
- Код \`'A'\` = 65, \`'B'\` = 66 ...
- Код \`'a'\` = 97, \`'b'\` = 98 ...
- Код пробела \`' '\` = 32.

⚠️ **Железное правило кавычек в C++**:
- \`'A'\` — одиночные кавычки используются **ТОЛЬКО** для одиночного символа типа \`char\`.
- \`"A"\` — двойные кавычки обозначают **строковый литерал** (массив символов, завершающийся нуль-терминатором \`\\0\`).`,
      },
      {
        id: 'sec-5-string',
        title: '2. Динамические строки std::string',
        content: `Для работы с полноценным текстом произвольной длины подключается библиотека \`#include <string>\`.
Тип \`std::string\` сам управляет памятью и может расширяться до любого нужного объема.

Базовые операции со строками:
- **Конкатенация (склеивание)**: оператор \`+\` объединяет две строки.
\`\`\`cpp
std::string first = "Ilm";
std::string second = "hona";
std::string full = first + second; // "Ilmhona"
\`\`\`
- **Длина строки**: метод \`.length()\` или \`.size()\` возвращает количество символов.
- **Доступ к символу**: квадратные скобки \`str[0]\` дают доступ к первому символу строки (индексация с нуля!).`,
      },
      {
        id: 'sec-5-bool',
        title: '3. Логический тип данных bool',
        content: `Тип **\`bool\` (boolean)** назван в честь английского математика Джорджа Буля. Он может принимать только два логических значения:
- \`true\` — истина (при выводе через \`cout\` печатается как цифра \`1\`).
- \`false\` — ложь (при выводе через \`cout\` печатается как цифра \`0\`).

Занимает в памяти 1 байт. Служит фундаментом для всех условных операторов и циклов, которые мы изучим на следующей неделе.`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Путаница между одинарными и двойными кавычками',
        badCode: `char letter = "A"; // ОШИБКА: "A" — это строка, а не char!\nstd::string text = 'Hello'; // ОШИБКА: 'Hello' — не char!`,
        goodCode: `char letter = 'A';\nstd::string text = "Hello";`,
        explanation: 'Одиночные кавычки — строго для одного символа char. Двойные — для строк string.',
      },
      {
        title: 'Попытка склеить два строковых литерала напрямую через +',
        badCode: `std::string s = "Привет, " + "Мир!"; // ОШИБКА КОМПИЛЯЦИИ`,
        goodCode: `std::string s = std::string("Привет, ") + "Мир!";`,
        explanation: 'В C++ литералы в кавычках являются строками языка Си (const char[]). Чтобы оператор + сработал, хотя бы один из операндов обязан быть объектом std::string.',
      },
    ],
    teacherTips: [
      'Чтобы cout выводил слова true и false вместо 1 и 0, используйте манипулятор std::boolalpha: std::cout << std::boolalpha << true;',
      'Помните, что индексация в строках начинается с 0: у слова "C++" нулевой символ — это \'C\'.',
    ],
    examples: [
      {
        id: 'ex-5-1',
        title: 'Пример 1. Работа с типом char и символьной арифметикой',
        description: 'Преобразование символа в код ASCII и смещение на следующий символ.',
        code: `#include <iostream>

int main() {
    char letter = 'A';

    std::cout << "Символ: " << letter << std::endl;
    std::cout << "ASCII-код символа 'A': " << int(letter) << std::endl;

    // Символьная арифметика: следующий символ по алфавиту
    char nextLetter = letter + 1;
    std::cout << "Следующий символ: " << nextLetter << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'int(letter)', explanation: 'Явное приведение типа (type cast) символа к целому числу для вывода ASCII-кода.' },
          { line: 'letter + 1', explanation: 'К числу 65 прибавляется 1 = 66, что соответствует букве B.' },
        ],
        output: `Символ: A\nASCII-код символа 'A': 65\nСледующий символ: B`,
        whyItWorks: 'Тип char в памяти является обычным целым числом размером в 1 байт.',
      },
      {
        id: 'ex-5-2',
        title: 'Пример 2. Создание и конкатенация строк std::string',
        description: 'Сборка приветственного сообщения из нескольких строковых переменных.',
        code: `#include <iostream>
#include <string>

int main() {
    std::string course = "C++ LVL 0";
    std::string school = "Ilmhona";

    std::string fullTitle = course + " в учебном центре " + school;

    std::cout << fullTitle << std::endl;
    std::cout << "Длина строки: " << fullTitle.length() << " символов" << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: '#include <string>', explanation: 'Обязательное подключение библиотеки стандартных строк.' },
          { line: 'course + " в ..."', explanation: 'Оператор + создает новую объединенную строку в динамической памяти.' },
          { line: 'fullTitle.length()', explanation: 'Метод length() возвращает точное число символов в строке.' },
        ],
        output: `C++ LVL 0 в учебном центре Ilmhona\nДлина строки: 34 символов`,
        whyItWorks: 'Класс std::string берет на себя все заботы о выделении памяти под текст.',
      },
      {
        id: 'ex-5-3',
        title: 'Пример 3. Логический тип bool и флаги состояний',
        description: 'Хранение результатов проверок в булевых переменных.',
        code: `#include <iostream>

int main() {
    bool isStudentPassed = true;
    bool isHomeworkLate = false;

    // Вывод по умолчанию (1 и 0)
    std::cout << "Студент сдал экзамен: " << isStudentPassed << std::endl;
    std::cout << "Работа просрочена: " << isHomeworkLate << std::endl;

    // Красивый вывод словами true / false
    std::cout << std::boolalpha;
    std::cout << "Словесный статус сдачи: " << isStudentPassed << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'bool isStudentPassed = true;', explanation: 'Инициализация булевой переменной значением истина.' },
          { line: 'std::boolalpha', explanation: 'Манипулятор потока вывода, переключающий отображение 1/0 на слова true/false.' },
        ],
        output: `Студент сдал экзамен: 1\nРабота просрочена: 0\nСловесный статус сдачи: true`,
        whyItWorks: 'Булевы значения преобразуются манипулятором в текстовые строки перед печатью.',
      },
      {
        id: 'ex-5-4',
        title: 'Пример 4. Доступ к отдельным буквам слова по индексу',
        description: 'Извлечение первой и последней буквы из слова.',
        code: `#include <iostream>
#include <string>

int main() {
    std::string word = "Ilmhona";

    char firstChar = word[0];
    char lastChar = word[word.length() - 1];

    std::cout << "Слово: " << word << std::endl;
    std::cout << "Первая буква: " << firstChar << std::endl;
    std::cout << "Последняя буква: " << lastChar << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'word[0]', explanation: 'Индекс 0 указывает на самый первый символ строки (\'I\').' },
          { line: 'word[word.length() - 1]', explanation: 'Последний символ всегда находится по индексу (длина - 1).' },
        ],
        output: `Слово: Ilmhona\nПервая буква: I\nПоследняя буква: a`,
        whyItWorks: 'В C++ строки ведут себя как индексированные массивы символов с непрерывным размещением в памяти.',
      },
      {
        id: 'ex-5-5',
        title: 'Пример 5. Перевод строчной латинской буквы в заглавную',
        description: 'Разница между строчными и заглавными буквами в ASCII составляет ровно 32.',
        code: `#include <iostream>

int main() {
    char lower = 'g';
    // 'a' = 97, 'A' = 65 -> разница 32
    char upper = lower - 32;

    std::cout << "Строчная: " << lower << " -> Заглавная: " << upper << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'lower - 32', explanation: 'Вычитание 32 переводит код строчной буквы ASCII в заглавную.' },
        ],
        output: 'Строчная: g -> Заглавная: G',
        whyItWorks: 'В кодовой таблице ASCII заглавные и строчные буквы английского алфавита идут с постоянным сдвигом в 32.',
      },
    ],
    practiceTasks: [
      {
        id: 't-5-1',
        difficulty: 'EASY',
        title: 'Задача 5.1: Вывод символа по его ASCII-коду',
        description: 'Число `int code = 65;`. Преобразуйте его в символ `char` и выведите букву `A`.',
        inputFormat: 'Нет ввода.',
        outputFormat: '`Символ: A`',
        sampleCases: [{ input: '', output: 'Символ: A' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int code = 65;\n    // Преобразуйте в char и выведите\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n\nint main() {\n    int code = 65;\n    char ch = char(code);\n    std::cout << "Символ: " << ch << std::endl;\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: 'Символ: A', isHidden: false }],
      },
      {
        id: 't-5-2',
        difficulty: 'EASY',
        title: 'Задача 5.2: Склейка ФИО',
        description: 'Даны строки `std::string surname = "Иванов";` и `std::string name = "Иван";`. Склейте их через пробел и выведите: `Студент: Иванов Иван`.',
        inputFormat: 'Нет ввода.',
        outputFormat: '`Студент: Иванов Иван`',
        sampleCases: [{ input: '', output: 'Студент: Иванов Иван' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string surname = "Иванов";\n    std::string name = "Иван";\n    // Ваш код\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: 'Студент: Иванов Иван', isHidden: false }],
      },
      {
        id: 't-5-3',
        difficulty: 'EASY',
        title: 'Задача 5.3: Длина строки пароля',
        description: 'Строка `std::string pass = "ilmhona2026";`. Выведите ее длину в формате: `Длина пароля: 11`.',
        inputFormat: 'Нет ввода.',
        outputFormat: '`Длина пароля: 11`',
        sampleCases: [{ input: '', output: 'Длина пароля: 11' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string pass = "ilmhona2026";\n    // Ваш код\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: 'Длина пароля: 11', isHidden: false }],
      },
      {
        id: 't-5-4',
        difficulty: 'MEDIUM',
        title: 'Задача 5.4: Инициалы из имени и фамилии',
        description: 'Даны `std::string name = "Alex";` и `std::string surname = "Smith";`. Извлеките первые буквы и выведите инициалы в формате: `Инициалы: A.S.`',
        inputFormat: 'Нет ввода.',
        outputFormat: '`Инициалы: A.S.`',
        sampleCases: [{ input: '', output: 'Инициалы: A.S.' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string name = "Alex";\n    std::string surname = "Smith";\n    // Ваш код\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: 'Инициалы: A.S.', isHidden: false }],
      },
      {
        id: 't-5-5',
        difficulty: 'MEDIUM',
        title: 'Задача 5.5: Вывод трех последовательных букв',
        description: 'Дан символ `char start = \'K\';`. Выведите текущую и две следующие буквы через пробел: `K L M`.',
        inputFormat: 'Нет ввода.',
        outputFormat: '`K L M`',
        sampleCases: [{ input: '', output: 'K L M' }],
        starterCode: `#include <iostream>\n\nint main() {\n    char start = 'K';\n    // Ваш код\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: 'K L M', isHidden: false }],
      },
      {
        id: 't-5-6',
        difficulty: 'MEDIUM',
        title: 'Задача 5.6: Проверка логического флага',
        description: 'Переменная `bool isOnline = true;`. Выведите две строки: сначала числовое представление (1), а затем словесное (true) с помощью boolalpha.',
        inputFormat: 'Нет ввода.',
        outputFormat: `1\ntrue`,
        sampleCases: [{ input: '', output: `1\ntrue` }],
        starterCode: `#include <iostream>\n\nint main() {\n    bool isOnline = true;\n    // Ваш код\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: `1\ntrue`, isHidden: false }],
      },
      {
        id: 't-5-7',
        difficulty: 'HARD',
        title: 'Задача 5.7: Создание рамки вокруг слова',
        description: 'Дано слово `std::string brand = "ilmhona";`. Вычислите длину рамки (длина слова + 4) и выведите слово в рамке из символов `+` и `-`:\n`+---------+`\n`| ilmhona |`\n`+---------+`',
        inputFormat: 'Нет ввода.',
        outputFormat: '3 строки рамки.',
        sampleCases: [{ input: '', output: `+---------+\n| ilmhona |\n+---------+` }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string brand = "ilmhona";\n    // Ваш код\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: `+---------+\n| ilmhona |\n+---------+`, isHidden: false }],
      },
      {
        id: 't-5-8',
        difficulty: 'HARD',
        title: 'Задача 5.8: Расчет разницы ASCII-кодов двух символов',
        description: 'Даны два символа: `char c1 = \'z\';` и `char c2 = \'a\';`. Посчитайте разницу их числовых кодов `int(c1) - int(c2)` и выведите: `Расстояние между z и a: 25`.',
        inputFormat: 'Нет ввода.',
        outputFormat: '`Расстояние между z и a: 25`',
        sampleCases: [{ input: '', output: 'Расстояние между z и a: 25' }],
        starterCode: `#include <iostream>\n\nint main() {\n    char c1 = 'z';\n    char c2 = 'a';\n    // Ваш код\n    return 0;\n}`,
        testCases: [{ input: '', expectedOutput: 'Расстояние между z и a: 25', isHidden: false }],
      },
    ],
    quiz: [
      {
        question: 'Сколько байт памяти занимает переменная типа char?',
        options: ['1 байт', '2 байта', '4 байта', '8 байт'],
        correctIndex: 0,
        explanation: 'Тип char занимает ровно 1 байт (8 бит) и может хранить 256 различных значений.',
      },
      {
        question: 'В чем разница между \'Z\' и "Z" в языке C++?',
        options: [
          '\'Z\' — одиночный символ char, а "Z" — строковый литерал из двух байт (\'Z\' и \'\\0\')',
          'Разницы нет, кавычки взаимозаменяемы',
          '\'Z\' — переменная, "Z" — число',
          '\'Z\' вызывает ошибку компиляции',
        ],
        correctIndex: 0,
        explanation: 'В C++ одинарные кавычки обозначают символ char, а двойные — нуль-терминированную строку.',
      },
      {
        question: 'Какую библиотеку необходимо подключить для работы со строками std::string?',
        options: ['<string>', '<cstring>', '<text>', '<strings.h>'],
        correctIndex: 0,
        explanation: '#include <string> подключает стандартный класс динамических строк C++.',
      },
      {
        question: 'Какой оператор используется для объединения (склейки) двух объектов std::string?',
        options: ['+ (плюс)', '& (амперсанд)', '* (умножение)', 'concat()'],
        correctIndex: 0,
        explanation: 'Для std::string перегружен оператор сложения (+), выполняющий конкатенацию.',
      },
      {
        question: 'Какие значения может принимать переменная типа bool?',
        options: ['Только true и false', 'Любые целые числа', 'Символы T и F', 'Да и Нет'],
        correctIndex: 0,
        explanation: 'Тип bool хранит исключительно логические значения истина (true) или ложь (false).',
      },
      {
        question: 'Что по умолчанию выведет команда: std::cout << true;?',
        options: ['1', 'true', 'yes', 'истина'],
        correctIndex: 0,
        explanation: 'По умолчанию стандартный поток выводит булевы значения как цифры: 1 для true и 0 для false.',
      },
      {
        question: 'Какой манипулятор включает словесный вывод булевых переменных (true / false)?',
        options: ['std::boolalpha', 'std::showpos', 'std::hex', 'std::fixed'],
        correctIndex: 0,
        explanation: 'std::boolalpha настраивает поток на вывод строк true/false вместо 1/0.',
      },
      {
        question: 'С какого индекса начинается нумерация символов в std::string?',
        options: ['С 0', 'С 1', 'С -1', 'С любого выбранного'],
        correctIndex: 0,
        explanation: 'Во всех стандартных коллекциях C++ индексация элементов строго начинается с нуля.',
      },
      {
        question: 'Какой метод возвращает количество символов в строке str?',
        options: ['str.length() или str.size()', 'str.count()', 'str.len()', 'sizeof(str)'],
        correctIndex: 0,
        explanation: 'Методы .length() и .size() у std::string являются синонимами и возвращают длину строки.',
      },
      {
        question: 'Чему равен результат выражения: char ch = \'A\' + 2; (код \'A\' равен 65)?',
        options: ['Символу \'C\' (код 67)', 'Символу \'B\'', 'Числу 130', 'Ошибке компиляции'],
        correctIndex: 0,
        explanation: '65 + 2 = 67. В таблице ASCII код 67 принадлежит заглавной латинской букве C.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 5.1: Проверка длины логина',
        difficulty: 'Базовый',
        description: 'Строка `std::string login = "user_2026";`. Выведите логин, его первый символ и общее количество символов в 3 строки.',
        inputFormat: 'Нет ввода.',
        outputFormat: '`Логин: user_2026`\n`Первый символ: u`\n`Длина: 9`',
        sample: 'Логин: user_2026\nПервый символ: u\nДлина: 9',
      },
      {
        title: 'ДЗ 5.2: Шифр Цезаря со сдвигом на +1',
        difficulty: 'Средний',
        description: 'Даны три символа: `char a = \'C\'; char b = \'A\'; char c = \'T\';`. Сдвиньте каждый символ на 1 вперед по алфавиту и выведите зашифрованное слово: `DBU`.',
        inputFormat: 'Нет ввода.',
        outputFormat: '`DBU`',
        sample: 'DBU',
      },
      {
        title: 'ДЗ 5.3: Маска телефонного номера',
        difficulty: 'Повышенный',
        description: 'Дана строка из 9 цифр: `std::string digits = "998901234";`. Сформируйте отформатированный номер вида `+998 (90) 123-4` с помощью конкатенации подстрок или символов.',
        inputFormat: 'Нет ввода.',
        outputFormat: 'Отформатированный номер телефона.',
        sample: '+998 (90) 123-4',
      },
    ],
    summary: {
      takeaways: [
        'Тип char хранит один символ размером 1 байт в кодировке ASCII.',
        'Одинарные кавычки \'A\' используются для char, двойные "A" — для строк.',
        'Библиотека <string> предоставляет мощный класс std::string для текста любой длины.',
        'Логический тип bool хранит true (1) или false (0).',
        'Манипулятор std::boolalpha переключает вывод булевых переменных на текстовый формат.',
      ],
      keyConstructs: [
        { construct: 'char', syntax: 'char ch = \'X\';', description: 'Символьный тип данных (1 байт, ASCII)' },
        { construct: 'std::string', syntax: 'std::string text = "Привет";', description: 'Динамическая строка текста' },
        { construct: 'bool', syntax: 'bool isActive = true;', description: 'Логический тип данных (true / false)' },
        { construct: 'std::boolalpha', syntax: 'std::cout << std::boolalpha << flag;', description: 'Вывод булевых значений словами' },
      ],
      skillsChecklist: [
        'Умею работать с символами и их числовыми кодами ASCII.',
        'Умею объединять строки и вычислять их длину.',
        'Понимаю разницу между символом, строкой и логическим типом.',
      ],
    },
  },

  // --- УРОК 6 ---
  {
    lessonNum: 6,
    weekIndex: 1,
    title: 'Урок 6. Пользовательский ввод std::cin и арифметика',
    shortDesc: 'Поток ввода std::cin, оператор >>. Арифметические операции: сложение, вычитание, умножение, деление и остаток от деления (%).',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Как работает поток ввода std::cin и оператор извлечения >>.',
        'Особенности ввода нескольких переменных за раз через пробелы и переводы строк.',
        'Разницу между целочисленным делением (/) и делением с плавающей точкой.',
        'Оператор остатка от деления (%) и его применение (четность, последняя цифра).',
        'Сокращенные операторы: +=, -=, *=, /=, %=, а также инкремент ++ и декремент --.',
      ],
      skills: [
        'Организация интерактивного ввода данных пользователем с клавиатуры.',
        'Вычисление сложных математических формул на C++.',
        'Выделение отдельных цифр многозначного числа с помощью % и /.',
      ],
      competencies: [
        'Способность строить интерактивные программы, реагирующие на действия пользователя.',
        'Алгоритмическое мышление при работе с числовыми свойствами.',
      ],
    },
    theorySections: [
      {
        id: 'sec-6-cin',
        title: '1. Поток ввода std::cin и оператор >>',
        content: `Объект **\`std::cin\` (Console Input)** из библиотеки \`<iostream>\` считывает данные из стандартного потока ввода (клавиатуры).

Для ввода используется оператор **извлечения из потока \`>>\`**. Обратите внимание на стрелочки: данные текут **ИЗ** потока \`cin\` **В** переменную:
\`\`\`cpp
int age;
std::cin >> age;
\`\`\`

**Как cin считывает данные**:
- Пропускает любые начальные пробелы, табуляции и символы перевода строки.
- Считывает символы до следующего пробельного разделителя.
- Преобразует символы в тип целевой переменной.
- Можно считывать несколько переменных цепочкой: \`std::cin >> a >> b >> c;\`.`,
      },
      {
        id: 'sec-6-arithmetic',
        title: '2. Пять базовых арифметических операций',
        content: `В C++ поддерживаются:
1. \`+\` — сложение (\`10 + 5 = 15\`).
2. \`-\` — вычитание (\`10 - 5 = 5\`).
3. \`*\` — умножение (\`10 * 5 = 50\`).
4. \`/\` — деление:
   - **Целочисленное**: если оба операнда целые, дробная часть **отбрасывается**: \`7 / 2 = 3\`!
   - **Вещественное**: если хотя бы один операнд \`double\`, деление точное: \`7.0 / 2 = 3.5\`.
5. \`%\` — остаток от деления (Modulo):
   - Работает **ТОЛЬКО** для целых чисел: \`7 % 2 = 1\`, \`10 % 3 = 1\`, \`12 % 4 = 0\`.`,
      },
      {
        id: 'sec-6-modulo-magic',
        title: '3. Магия оператора % (остаток от деления)',
        content: `Оператор \`%\` — один из самых мощных инструментов в олимпиадном и прикладном программировании:
- **Проверка на четность**: если \`x % 2 == 0\`, то число четное.
- **Получение последней цифры числа**: \`x % 10\` всегда дает последнюю цифру в десятичной записи (\`148 % 10 = 8\`).
- **Удаление последней цифры числа**: \`x / 10\` отрезает последнюю цифру (\`148 / 10 = 14\`).
- **Зацикливание диапазона**: \`x % N\` всегда возвращает число от \`0\` до \`N - 1\`.`,
      },
      {
        id: 'sec-6-increment',
        title: '4. Сокращенная запись и инкремент / декремент',
        content: `Вместо длинной записи \`x = x + 5;\` в C++ принято писать:
- \`x += 5;\` (прибавить 5)
- \`x -= 3;\` (вычесть 3)
- \`x *= 2;\` (умножить на 2)
- \`x /= 4;\` (разделить на 4)

**Инкремент и декремент**:
- \`x++;\` или \`++x;\` — увеличить значение на 1 (инкремент).
- \`x--;\` или \`--x;\` — уменьшить значение на 1 (декремент).`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Ожидание дробного результата при делении целых чисел',
        badCode: `int a = 5, b = 2;\ndouble res = a / b; // В res запишется 2.0, а не 2.5!`,
        goodCode: `int a = 5, b = 2;\ndouble res = double(a) / b; // В res запишется 2.5`,
        explanation: 'Сначала выполняется деление int на int (дает целое 2), и только затем 2 преобразуется в double 2.0. Нужно хотя бы один операнд явно сделать дробным.',
      },
      {
        title: 'Попытка применить оператор % к вещественным числам double',
        badCode: `double res = 5.5 % 2.0; // ОШИБКА КОМПИЛЯЦИИ: invalid operands to %`,
        goodCode: `// Оператор % работает строго с целыми типами (int, long long)`,
        explanation: 'Для дробных чисел остаток считается через функцию fmod() из библиотеки <cmath>.',
      },
    ],
    teacherTips: [
      'Перед std::cin всегда выводите подсказку пользователю: std::cout << "Введите число: ";',
      'При вводе текста с пробелами обычный cin >> str считывает только первое слово. Для целой строки используют getline(std::cin, str).',
    ],
    examples: [
      {
        id: 'ex-6-1',
        title: 'Пример 1. Ввод двух чисел и базовые расчеты',
        description: 'Интерактивная программа сложения и умножения двух чисел.',
        code: `#include <iostream>

int main() {
    int a = 0, b = 0;

    // Вводим два числа
    std::cin >> a >> b;

    std::cout << "Сумма: " << a + b << std::endl;
    std::cout << "Произведение: " << a * b << std::endl;
    std::cout << "Разность: " << a - b << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'std::cin >> a >> b;', explanation: 'Считывает два целых числа, разделенных пробелом или переводом строки.' },
        ],
        output: 'Сумма: 30\nПроизведение: 200\nРазность: -10',
        whyItWorks: 'Поток cin последовательно заполняет переменные a и b из входящего буфера ввода.',
      },
      {
        id: 'ex-6-2',
        title: 'Пример 2. Разница между целочисленным и дробным делением',
        description: 'Наглядное сравнение работы оператора / для разных типов.',
        code: `#include <iostream>

int main() {
    int x = 9, y = 4;

    std::cout << "Целочисленное: 9 / 4 = " << x / y << std::endl;
    std::cout << "Остаток: 9 % 4 = " << x % y << std::endl;
    std::cout << "Точное деление: 9.0 / 4 = " << 9.0 / y << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'x / y', explanation: '9 / 4 = 2 (дробная часть .25 отбрасывается).' },
          { line: 'x % y', explanation: '9 % 4 = 1 (так как 9 = 4 * 2 + 1).' },
          { line: '9.0 / y', explanation: 'Поскольку 9.0 является double, результат тоже double: 2.25.' },
        ],
        output: `Целочисленное: 9 / 4 = 2\nОстаток: 9 % 4 = 1\nТочное деление: 9.0 / 4 = 2.25`,
        whyItWorks: 'Тип результата арифметической операции совпадает с наиболее широким типом операндов.',
      },
      {
        id: 'ex-6-3',
        title: 'Пример 3. Разложение трехзначного числа на цифры',
        description: 'Выделение сотен, десятков и единиц с помощью / и %.',
        code: `#include <iostream>

int main() {
    int number = 385;

    int hundreds = number / 100;        // 385 / 100 = 3
    int tens = (number / 10) % 10;      // 385 / 10 = 38; 38 % 10 = 8
    int units = number % 10;            // 385 % 10 = 5

    std::cout << "Число: " << number << std::endl;
    std::cout << "Сотни: " << hundreds << ", Десятки: " << tens << ", Единицы: " << units << std::endl;
    std::cout << "Сумма цифр: " << hundreds + tens + units << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'number / 100', explanation: 'Отрезает две младшие цифры, оставляя число сотен.' },
          { line: 'number % 10', explanation: 'Возвращает остаток от деления на 10 (самую последнюю цифру).' },
        ],
        output: `Число: 385\nСотни: 3, Десятки: 8, Единицы: 5\nСумма цифр: 16`,
        whyItWorks: 'Комбинация деления на основание системы счисления и взятия остатка позволяет извлечь любую цифру.',
      },
      {
        id: 'ex-6-4',
        title: 'Пример 4. Сокращенные операции и инкременты',
        description: 'Демонстрация работы +=, *= и ++.',
        code: `#include <iostream>

int main() {
    int score = 100;

    score += 50;  // score = 150
    score *= 2;   // score = 300
    score++;      // score = 301

    std::cout << "Итоговый счет: " << score << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'score += 50;', explanation: 'Эквивалентно score = score + 50.' },
          { line: 'score++;', explanation: 'Инкремент — увеличивает значение на единицу.' },
        ],
        output: 'Итоговый счет: 301',
        whyItWorks: 'Сокращенные операторы делают код компактнее и оптимизируются компилятором.',
      },
      {
        id: 'ex-6-5',
        title: 'Пример 5. Перевод минут в формат ЧАСЫ:МИНУТЫ',
        description: 'Реальная задача перевода общего времени в минутах.',
        code: `#include <iostream>

int main() {
    int totalMinutes = 135;

    int hours = totalMinutes / 60;      // 135 / 60 = 2 часа
    int minutes = totalMinutes % 60;    // 135 % 60 = 15 минут

    std::cout << totalMinutes << " минут — это " << hours << " ч. " << minutes << " мин." << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'totalMinutes / 60', explanation: 'Целое число часов.' },
          { line: 'totalMinutes % 60', explanation: 'Оставшиеся минуты, не вошедшие в целые часы.' },
        ],
        output: '135 минут — это 2 ч. 15 мин.',
        whyItWorks: 'Оператор % идеально находит остаток от деления на временной базис.',
      },
    ],
    practiceTasks: [
      {
        id: 't-6-1',
        difficulty: 'EASY',
        title: 'Задача 6.1: Удвоение введенного числа',
        description: 'Пользователь вводит целое число `n`. Выведите число, увеличенное в 2 раза.',
        inputFormat: 'Одно целое число.',
        outputFormat: 'Одно целое число — результат умножения на 2.',
        sampleCases: [{ input: '7', output: '14' }, { input: '-4', output: '-8' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    // Ваш код\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    std::cout << n * 2 << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '7', expectedOutput: '14', isHidden: false },
          { input: '-4', expectedOutput: '-8', isHidden: false },
          { input: '0', expectedOutput: '0', isHidden: true },
        ],
      },
      {
        id: 't-6-2',
        difficulty: 'EASY',
        title: 'Задача 6.2: Сумма трех введенных чисел',
        description: 'Считайте три целых числа и выведите их сумму.',
        inputFormat: 'Три целых числа через пробел.',
        outputFormat: 'Одно целое число — сумма.',
        sampleCases: [{ input: '10 20 30', output: '60' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int a, b, c;\n    std::cin >> a >> b >> c;\n    // Ваш код\n    return 0;\n}`,
        testCases: [
          { input: '10 20 30', expectedOutput: '60', isHidden: false },
          { input: '5 -2 7', expectedOutput: '10', isHidden: false },
        ],
      },
      {
        id: 't-6-3',
        difficulty: 'EASY',
        title: 'Задача 6.3: Последняя цифра числа',
        description: 'Дано натуральное число `N`. Выведите его последнюю цифру с помощью оператора остатка `% 10`.',
        inputFormat: 'Одно натуральное число.',
        outputFormat: 'Одна цифра.',
        sampleCases: [{ input: '358', output: '8' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    // Ваш код\n    return 0;\n}`,
        testCases: [
          { input: '358', expectedOutput: '8', isHidden: false },
          { input: '40', expectedOutput: '0', isHidden: false },
          { input: '7', expectedOutput: '7', isHidden: true },
        ],
      },
      {
        id: 't-6-4',
        difficulty: 'MEDIUM',
        title: 'Задача 6.4: Деление яблок поровну',
        description: '`N` школьников делят `K` яблок поровну. Неделимый остаток остается в корзине. Считайте `N` и `K`. Выведите в первой строке количество яблок на каждого школьника (`K / N`), а во второй строке — остаток в корзине (`K % N`).',
        inputFormat: 'Два числа: N (школьники) и K (яблоки).',
        outputFormat: 'Две строки.',
        sampleCases: [{ input: '3 14', output: `4\n2` }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n, k;\n    std::cin >> n >> k;\n    // Ваш код\n    return 0;\n}`,
        testCases: [
          { input: '3 14', expectedOutput: `4\n2`, isHidden: false },
          { input: '5 25', expectedOutput: `5\n0`, isHidden: false },
        ],
      },
      {
        id: 't-6-5',
        difficulty: 'MEDIUM',
        title: 'Задача 6.5: Сумма цифр двузначного числа',
        description: 'Дано двузначное число (от 10 до 99). Найдите сумму его десятков и единиц.',
        inputFormat: 'Одно двузначное число.',
        outputFormat: 'Сумма цифр.',
        sampleCases: [{ input: '47', output: '11' }, { input: '90', output: '9' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    // Ваш код\n    return 0;\n}`,
        testCases: [
          { input: '47', expectedOutput: '11', isHidden: false },
          { input: '90', expectedOutput: '9', isHidden: false },
        ],
      },
      {
        id: 't-6-6',
        difficulty: 'MEDIUM',
        title: 'Задача 6.6: Точное среднее двух целых чисел',
        description: 'Пользователь вводит два целых числа. Выведите их точное среднее арифметическое в виде вещественного числа (double).',
        inputFormat: 'Два целых числа.',
        outputFormat: 'Вещественное число.',
        sampleCases: [{ input: '4 5', output: '4.5' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int a, b;\n    std::cin >> a >> b;\n    // Ваш код\n    return 0;\n}`,
        testCases: [
          { input: '4 5', expectedOutput: '4.5', isHidden: false },
          { input: '10 20', expectedOutput: '15', isHidden: false },
        ],
      },
      {
        id: 't-6-7',
        difficulty: 'HARD',
        title: 'Задача 6.7: Следующее четное число',
        description: 'Дано целое число `n`. Выведите следующее за ним четное число. Решите задачу математической формулой без использования оператора if.',
        inputFormat: 'Целое число n.',
        outputFormat: 'Следующее четное число.',
        sampleCases: [{ input: '7', output: '8' }, { input: '8', output: '10' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    // Формула: n + 2 - (n % 2)\n    std::cout << n + 2 - (n % 2) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '7', expectedOutput: '8', isHidden: false },
          { input: '8', expectedOutput: '10', isHidden: false },
        ],
      },
      {
        id: 't-6-8',
        difficulty: 'HARD',
        title: 'Задача 6.8: Стоимость покупки в рублях и копейках',
        description: 'Пирожок стоит `A` рублей и `B` копеек. Считайте `A`, `B` и количество пирожков `N`. Выведите через пробел суммарную стоимость: количество рублей и копеек.',
        inputFormat: 'Три числа: A, B, N.',
        outputFormat: 'Два числа через пробел: Рубли Копейки.',
        sampleCases: [{ input: '10 15 2', output: '20 30' }, { input: '2 50 4', output: '10 0' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int a, b, n;\n    std::cin >> a >> b >> n;\n    // Переведите всё в копейки: total = (a * 100 + b) * n;\n    // Затем разделите: total / 100 и total % 100\n    return 0;\n}`,
        testCases: [
          { input: '10 15 2', expectedOutput: '20 30', isHidden: false },
          { input: '2 50 4', expectedOutput: '10 0', isHidden: false },
        ],
      },
    ],
    quiz: [
      {
        question: 'Какой оператор используется для извлечения данных из входного потока std::cin?',
        options: ['>>', '<<', '->', '=='],
        correctIndex: 0,
        explanation: 'Оператор >> извлекает данные из cin и помещает их в переменную.',
      },
      {
        question: 'Что служит разделителем при вводе нескольких чисел через cin >> a >> b;?',
        options: [
          'Любые пробельные символы: пробел, табуляция, перевод строки (Enter)',
          'Строго только запятая',
          'Точка с запятой',
          'Символ решетки #',
        ],
        correctIndex: 0,
        explanation: 'Стандартный поток cin трактует любые последовательности пробелов, табуляций и Enter как разделители.',
      },
      {
        question: 'Чему равен результат целочисленного деления: 17 / 5?',
        options: ['3', '3.4', '4', '2'],
        correctIndex: 0,
        explanation: 'Целочисленное деление 17 / 5 отбрасывает дробную часть и возвращает целое число 3.',
      },
      {
        question: 'Чему равен результат остатка от деления: 17 % 5?',
        options: ['2', '3', '4', '1'],
        correctIndex: 0,
        explanation: '17 = 5 * 3 + 2. Остаток от деления равен 2.',
      },
      {
        question: 'Как получить последнюю цифру любого положительного целого числа x?',
        options: ['x % 10', 'x / 10', 'x % 2', 'x - 10'],
        correctIndex: 0,
        explanation: 'Остаток от деления на 10 всегда возвращает последнюю цифру в десятичной системе.',
      },
      {
        question: 'Как отрезать последнюю цифру у целого числа x?',
        options: ['x / 10', 'x % 10', 'x - 10', 'x * 10'],
        correctIndex: 0,
        explanation: 'Целочисленное деление на 10 удаляет разряд единиц (например 123 / 10 = 12).',
      },
      {
        question: 'Что делает оператор a += 7;?',
        options: ['Увеличивает переменную a на 7 (a = a + 7)', 'Сравнивает a с 7', 'Умножает a на 7', 'Присваивает a значение 7'],
        correctIndex: 0,
        explanation: 'a += 7 является сокращенной записью выражения a = a + 7.',
      },
      {
        question: 'Что делает унарный оператор x++;?',
        options: ['Увеличивает значение x ровно на 1', 'Удваивает x', 'Возводит x в квадрат', 'Ошибочная команда'],
        correctIndex: 0,
        explanation: 'Оператор ++ называется инкрементом и прибавляет 1 к значению переменной.',
      },
      {
        question: 'Можно ли применить оператор % к двум переменным типа double: 7.5 % 2.0?',
        options: [
          'Нет, оператор % определен строго для целочисленных типов и вызовет ошибку компиляции',
          'Да, результат будет 1.5',
          'Да, но результат округлится до целого',
          'Только в стандарте C++23',
        ],
        correctIndex: 0,
        explanation: 'Оператор % в C++ применим исключительно к целым типам (int, long long, char).',
      },
      {
        question: 'Какое значение будет в переменной res: double res = 5 / 2;?',
        options: ['2.0 (потому что сначала делились два целых числа)', '2.5', '2', '3.0'],
        correctIndex: 0,
        explanation: 'Оба операнда 5 и 2 целочисленные, их деление дает 2, которое затем превращается в double 2.0.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 6.1: Сумма цифр трехзначного числа из ввода',
        difficulty: 'Базовый',
        description: 'Пользователь вводит трехзначное число. Выведите сумму его цифр.',
        inputFormat: 'Трехзначное число (например 257).',
        outputFormat: 'Одно число — сумма цифр (14).',
        sample: '14',
      },
      {
        title: 'ДЗ 6.2: Электронные часы',
        difficulty: 'Средний',
        description: 'С начала суток прошло N минут. Определите, сколько часов и минут будут показывать электронные часы в этот момент. (Число N может превышать 1440 минут — используйте остаток от деления на 1440).',
        inputFormat: 'Число N.',
        outputFormat: 'Часы Минуты через пробел.',
        sample: '2 30',
      },
      {
        title: 'ДЗ 6.3: Автопробег',
        difficulty: 'Повышенный',
        description: 'За день машина проезжает N километров. Сколько полных и неполных дней потребуется, чтобы проехать маршрут длиной M километров? (Формула без if: `(M + N - 1) / N`).',
        inputFormat: 'Два числа: N и M.',
        outputFormat: 'Количество дней.',
        sample: '4',
      },
    ],
    summary: {
      takeaways: [
        'std::cin с оператором >> считывает данные из стандартного потока ввода.',
        'Разделителями при вводе служат пробелы, символы табуляции и переводы строк.',
        'Целочисленное деление отбрасывает остаток, а оператор % вычисляет его.',
        'Комбинация % 10 и / 10 позволяет поразрядно разбирать любые целые числа.',
        'Сокращенные операторы +=, -=, *=, /= и инкремент ++ делают код лаконичным.',
      ],
      keyConstructs: [
        { construct: 'std::cin >>', syntax: 'std::cin >> a >> b;', description: 'Ввод значений переменных из консоли' },
        { construct: '/', syntax: 'int q = a / b;', description: 'Целочисленное деление' },
        { construct: '%', syntax: 'int rem = a % b;', description: 'Остаток от деления целых чисел (Modulo)' },
        { construct: '++', syntax: 'counter++;', description: 'Оператор инкремента (увеличение на 1)' },
      ],
      skillsChecklist: [
        'Умею писать интерактивные программы со считыванием данных через std::cin.',
        'Понимаю разницу между / и % и умею извлекать цифры из числа.',
        'Умею вычислять математические выражения с вещественными и целыми числами.',
      ],
    },
  },
];

