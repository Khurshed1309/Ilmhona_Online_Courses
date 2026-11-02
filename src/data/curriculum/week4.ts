import { LessonData } from './types';

export const week4Lessons: LessonData[] = [
  // --- УРОК 10 ---
  {
    lessonNum: 10,
    weekIndex: 3,
    title: 'Урок 10. Цикл со счетчиком for и накопление сумм',
    shortDesc: 'Синтаксис for, инициализация, условие, шаг (инкремент). Паттерны накопления суммы, произведения и счетчика.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Зачем нужны циклы и как они избавляют от дублирования кода (DRY).',
        'Анатомия цикла for: секция инициализации, секция условия, секция шага.',
        'Паттерн «накопитель»: вычисление суммы от 1 до N, подсчет факториала N!.',
        'Паттерн «счетчик»: подсчет количества элементов, удовлетворяющих условию.',
        'Движение счетчика в обратную сторону (обратный отсчет) и с произвольным шагом (+2, +5).',
      ],
      skills: [
        'Написание циклов for для перебора числовых диапазонов.',
        'Вычисление сумм, факториалов и средних арифметических значений.',
        'Контроль за границами диапазона (избежание ошибки Off-by-One).',
      ],
      competencies: [
        'Понимание циклических алгоритмов и вычислительной сложности O(N).',
        'Уверенное использование переменных-накопителей.',
      ],
    },
    theorySections: [
      {
        id: 'sec-10-for-anatomy',
        title: '1. Анатомия цикла for',
        content: `**Цикл** — это конструкция языка, позволяющая многократно выполнять один и тот же блок кода.

Цикл **\`for\`** используется тогда, когда количество повторений известно заранее:
\`\`\`cpp
for (инициализация; условие_продолжения; шаг) {
    // Тело цикла
}
\`\`\`
Порядок работы:
1. **Инициализация** (\`int i = 0\`): выполняется ровно **один раз** перед началом цикла. Создается переменная-счетчик (итератор).
2. **Проверка условия** (\`i < N\`): если истинно — выполняем тело цикла; если ложно — цикл немедленно завершается.
3. **Тело цикла**: инструкции внутри \`{}\`.
4. **Шаг** (\`i++\`): выполняется **после каждого** прохода тела цикла, затем возврат к шагу 2.`,
      },
      {
        id: 'sec-10-accumulator',
        title: '2. Паттерн «Накопитель» (Сумма и Произведение)',
        content: `Классическая задача программирования — сложить все числа от 1 до N:
\`\`\`cpp
int sum = 0; // ОБЯЗАТЕЛЬНО инициализируем 0 перед циклом!
for (int i = 1; i <= n; i++) {
    sum += i; // Накапливаем сумму
}
\`\`\`
⚠️ **Правило начального значения**:
- Для **суммы** стартовое значение накопителя всегда **\`0\`** (нейтральный элемент сложения).
- Для **произведения (факториала)** стартовое значение всегда **\`1\`** (умножение на 0 уничтожит результат!).`,
      },
      {
        id: 'sec-10-step-directions',
        title: '3. Различные направления и шаг цикла',
        content: `Счетчик цикла не обязан увеличиваться на 1:
- **Обратный отсчет**: \`for (int i = 10; i >= 1; i--)\`
- **Шаг через 2 (только четные числа)**: \`for (int i = 2; i <= 100; i += 2)\`
- **Степени двойки (умножение)**: \`for (int i = 1; i <= 1024; i *= 2)\``,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Ошибка «на единицу» (Off-by-One Error)',
        badCode: `// Требуется перебрать числа от 1 до 10 включительно:\nfor (int i = 1; i < 10; i++) // ОШИБКА: число 10 не будет обработано!`,
        goodCode: `for (int i = 1; i <= 10; i++) // ПРАВИЛЬНО: <= 10`,
        explanation: 'Внимательно следите за знаками < и <=, чтобы не потерять крайние значения диапазона.',
      },
      {
        title: 'Объявление переменной-накопителя внутри тела цикла',
        badCode: `for (int i = 1; i <= n; i++) {\n    int sum = 0; // ОШИБКА: sum обнуляется на каждом шаге!\n    sum += i;\n}`,
        goodCode: `int sum = 0; // ПРАВИЛЬНО: объявляем ДО цикла\nfor (int i = 1; i <= n; i++) {\n    sum += i;\n}`,
        explanation: 'Переменная, объявленная внутри блока {}, создается заново и уничтожается при каждой итерации.',
      },
    ],
    teacherTips: [
      'Имя переменной-итератора традиционно обозначают буквами i, j, k (от слова index / iterator).',
      'Если вам нужно просуммировать очень большие числа, используйте long long для переменной-накопителя, чтобы избежать переполнения.',
    ],
    examples: [
      {
        id: 'ex-10-1',
        title: 'Пример 1. Печать чисел от 1 до 5',
        description: 'Базовый проход цикла с выводом текущего значения счетчика.',
        code: `#include <iostream>

int main() {
    for (int i = 1; i <= 5; i++) {
        std::cout << "Шаг номер: " << i << std::endl;
    }
    return 0;
}`,
        explanationLines: [
          { line: 'int i = 1', explanation: 'Начинаем счетчик с единицы.' },
          { line: 'i <= 5', explanation: 'Цикл крутится, пока i не превысит 5.' },
          { line: 'i++', explanation: 'После каждой итерации i увеличивается на 1.' },
        ],
        output: `Шаг номер: 1\nШаг номер: 2\nШаг номер: 3\nШаг номер: 4\nШаг номер: 5`,
        whyItWorks: 'Цикл выполняет 5 итераций, последовательно подставляя значения i от 1 до 5.',
      },
      {
        id: 'ex-10-2',
        title: 'Пример 2. Сумма чисел от 1 до N',
        description: 'Использование переменной-накопителя суммы.',
        code: `#include <iostream>

int main() {
    int n = 10;
    int sum = 0;

    for (int i = 1; i <= n; i++) {
        sum += i;
    }

    std::cout << "Сумма чисел от 1 до " << n << " равна: " << sum << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'int sum = 0;', explanation: 'Начальное значение суммы обязательно равно нулю.' },
          { line: 'sum += i;', explanation: 'Прибавляем текущее i к накопленной сумме.' },
        ],
        output: 'Сумма чисел от 1 до 10 равна: 55',
        whyItWorks: 'Сумма 1+2+3+4+5+6+7+8+9+10 накапливается за 10 шагов цикла.',
      },
      {
        id: 'ex-10-3',
        title: 'Пример 3. Вычисление факториала (N!)',
        description: 'Накопление произведения чисел от 1 до N (например, 5! = 120).',
        code: `#include <iostream>

int main() {
    int n = 5;
    long long factorial = 1; // Стартуем с 1!

    for (int i = 1; i <= n; i++) {
        factorial *= i;
    }

    std::cout << n << "! = " << factorial << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'long long factorial = 1;', explanation: 'Произведение накапливается в 64-битном long long со стартовым значением 1.' },
          { line: 'factorial *= i;', explanation: 'Умножение накопителя на текущее число.' },
        ],
        output: '5! = 120',
        whyItWorks: '1 * 1 * 2 * 3 * 4 * 5 = 120.',
      },
      {
        id: 'ex-10-4',
        title: 'Пример 4. Обратный отсчет времени (Таймер)',
        description: 'Уменьшение счетчика с помощью декремента i--.',
        code: `#include <iostream>

int main() {
    std::cout << "Обратный отсчет до старта ракеты:\\n";
    for (int i = 5; i >= 1; i--) {
        std::cout << i << "...\\n";
    }
    std::cout << "ПОЕХАЛИ! 🚀\\n";
    return 0;
}`,
        explanationLines: [
          { line: 'int i = 5; i >= 1; i--', explanation: 'Движение вниз от 5 до 1 включительно.' },
        ],
        output: `Обратный отсчет до старта ракеты:\n5...\n4...\n3...\n2...\n1...\nПОЕХАЛИ! 🚀`,
        whyItWorks: 'На каждом шаге i уменьшается на 1, пока не станет меньше 1.',
      },
      {
        id: 'ex-10-5',
        title: 'Пример 5. Подсчет количества четных чисел в диапазоне',
        description: 'Паттерн счетчика с фильтрацией через if внутри for.',
        code: `#include <iostream>

int main() {
    int count = 0;

    for (int i = 1; i <= 20; i++) {
        if (i % 2 == 0) {
            count++; // Увеличиваем счетчик найденных четных чисел
        }
    }

    std::cout << "Четных чисел от 1 до 20: " << count << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'if (i % 2 == 0) count++;', explanation: 'Счетчик увеличивается только тогда, когда очередное число четное.' },
        ],
        output: 'Четных чисел от 1 до 20: 10',
        whyItWorks: 'Из 20 чисел ровно 10 являются четными.',
      },
    ],
    practiceTasks: [
      {
        id: 't-10-1',
        difficulty: 'EASY',
        title: 'Задача 10.1: Вывод чисел от 1 до N в строчку',
        description: 'Считайте натуральное число `N`. Выведите через пробел все числа от 1 до N.',
        inputFormat: 'Одно число N.',
        outputFormat: 'Числа от 1 до N через пробел.',
        sampleCases: [{ input: '5', output: '1 2 3 4 5' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    // Ваш цикл for\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    for (int i = 1; i <= n; i++) {\n        std::cout << i << (i == n ? "" : " ");\n    }\n    std::cout << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '5', expectedOutput: '1 2 3 4 5', isHidden: false },
          { input: '3', expectedOutput: '1 2 3', isHidden: false },
        ],
      },
      {
        id: 't-10-2',
        difficulty: 'EASY',
        title: 'Задача 10.2: Сумма чисел от 1 до N',
        description: 'Пользователь вводит натуральное число `N`. Выведите сумму всех чисел от 1 до N включительно.',
        inputFormat: 'Число N.',
        outputFormat: 'Одно целое число — сумма.',
        sampleCases: [{ input: '10', output: '55' }, { input: '4', output: '10' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    int sum = 0;\n    // Накопите сумму в цикле\n    std::cout << sum << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '10', expectedOutput: '55', isHidden: false },
          { input: '4', expectedOutput: '10', isHidden: false },
          { input: '100', expectedOutput: '5050', isHidden: true },
        ],
      },
      {
        id: 't-10-3',
        difficulty: 'EASY',
        title: 'Задача 10.3: Таблица квадратов чисел',
        description: 'Для всех чисел от 1 до `N` выведите их квадраты через пробел.',
        inputFormat: 'Число N.',
        outputFormat: 'Квадраты чисел через пробел: `1 4 9 16...`',
        sampleCases: [{ input: '4', output: '1 4 9 16' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    for (int i = 1; i <= n; i++) {\n        std::cout << i * i << (i == n ? "" : " ");\n    }\n    std::cout << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '4', expectedOutput: '1 4 9 16', isHidden: false },
          { input: '3', expectedOutput: '1 4 9', isHidden: false },
        ],
      },
      {
        id: 't-10-4',
        difficulty: 'MEDIUM',
        title: 'Задача 10.4: Факториал числа N!',
        description: 'Вычислите факториал числа `N` (1 <= N <= 12). Для N=0 и N=1 факториал равен 1.',
        inputFormat: 'Число N.',
        outputFormat: 'Одно число N!',
        sampleCases: [{ input: '5', output: '120' }, { input: '6', output: '720' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    long long fact = 1;\n    // Ваш код\n    std::cout << fact << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '5', expectedOutput: '120', isHidden: false },
          { input: '6', expectedOutput: '720', isHidden: false },
          { input: '1', expectedOutput: '1', isHidden: true },
        ],
      },
      {
        id: 't-10-5',
        difficulty: 'MEDIUM',
        title: 'Задача 10.5: Четные числа в диапазоне от A до B',
        description: 'Даны два целых числа `A` и `B` (A <= B). Выведите через пробел все четные числа на этом отрезке.',
        inputFormat: 'Два числа A и B.',
        outputFormat: 'Четные числа через пробел.',
        sampleCases: [{ input: '3 9', output: '4 6 8' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int a, b;\n    std::cin >> a >> b;\n    // Ваш код\n    return 0;\n}`,
        testCases: [
          { input: '3 9', expectedOutput: '4 6 8', isHidden: false },
          { input: '2 6', expectedOutput: '2 4 6', isHidden: false },
        ],
      },
      {
        id: 't-10-6',
        difficulty: 'MEDIUM',
        title: 'Задача 10.6: Подсчет количества делителей числа',
        description: 'Дано натуральное число `x`. Найдите и выведите количество его натуральных делителей (включая 1 и само число).',
        inputFormat: 'Число x.',
        outputFormat: 'Количество делителей.',
        sampleCases: [{ input: '6', output: '4' }, { input: '7', output: '2' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int x;\n    std::cin >> x;\n    int count = 0;\n    for (int i = 1; i <= x; i++) {\n        if (x % i == 0) count++;\n    }\n    std::cout << count << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '6', expectedOutput: '4', isHidden: false },
          { input: '7', expectedOutput: '2', isHidden: false },
          { input: '12', expectedOutput: '6', isHidden: true },
        ],
      },
      {
        id: 't-10-7',
        difficulty: 'HARD',
        title: 'Задача 10.7: Сумма четных и сумма нечетных чисел',
        description: 'Дано число `N`. Посчитайте отдельно сумму всех четных и сумму всех нечетных чисел от 1 до N. Выведите их через пробел: `СуммаЧетных СуммаНечетных`.',
        inputFormat: 'Число N.',
        outputFormat: 'Два числа через пробел.',
        sampleCases: [{ input: '6', output: '12 9' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    int evenSum = 0, oddSum = 0;\n    for (int i = 1; i <= n; i++) {\n        if (i % 2 == 0) evenSum += i;\n        else oddSum += i;\n    }\n    std::cout << evenSum << " " << oddSum << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '6', expectedOutput: '12 9', isHidden: false },
          { input: '5', expectedOutput: '6 9', isHidden: false },
        ],
      },
      {
        id: 't-10-8',
        difficulty: 'HARD',
        title: 'Задача 10.8: Проверка числа на простоту (Prime Number)',
        description: 'Число называется простым, если оно больше 1 и делится только на 1 и на само себя. Считайте число N (N >= 2). Если оно простое, выведите `PRIME`, иначе `COMPOSITE`.',
        inputFormat: 'Число N >= 2.',
        outputFormat: '`PRIME` или `COMPOSITE`.',
        sampleCases: [{ input: '7', output: 'PRIME' }, { input: '9', output: 'COMPOSITE' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    bool isPrime = true;\n    for (int i = 2; i * i <= n; i++) {\n        if (n % i == 0) { isPrime = false; break; }\n    }\n    if (isPrime) std::cout << "PRIME" << std::endl;\n    else std::cout << "COMPOSITE" << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '7', expectedOutput: 'PRIME', isHidden: false },
          { input: '9', expectedOutput: 'COMPOSITE', isHidden: false },
          { input: '13', expectedOutput: 'PRIME', isHidden: true },
          { input: '25', expectedOutput: 'COMPOSITE', isHidden: true },
        ],
      },
    ],
    quiz: [
      {
        question: 'Из каких трех частей состоит заголовок цикла for?',
        options: [
          'Инициализация, условие продолжения, шаг (инкремент)',
          'Ввод, вывод, сохранение',
          'Сравнение, сложение, вычитание',
          'Только условие',
        ],
        correctIndex: 0,
        explanation: 'for (init; condition; step) содержит начальную установку, предикат продолжения и операцию шага.',
      },
      {
        question: 'Сколько раз выполнится цикл: for (int i = 0; i < 5; i++)?',
        options: ['Ровно 5 раз (при i = 0, 1, 2, 3, 4)', '4 раза', '6 раз', 'Бесконечно'],
        correctIndex: 0,
        explanation: 'Счетчик проходит 5 значений: 0, 1, 2, 3, 4. При i=5 условие (5 < 5) становится ложным.',
      },
      {
        question: 'Чему должно быть равно начальное значение переменной-накопителя для произведения чисел (факториала)?',
        options: [
          '1 (так как умножение на 0 обнулит весь результат)',
          '0',
          '-1',
          'Любому случайному числу',
        ],
        correctIndex: 0,
        explanation: '1 является нейтральным элементом умножения: x * 1 = x.',
      },
      {
        question: 'Что произойдет, если написать цикл: for (int i = 1; i > 0; i++)?',
        options: [
          'Потенциально бесконечный цикл (переполнение int)',
          'Цикл не выполнится ни разу',
          'Ошибка компиляции',
          'Компьютер выключится',
        ],
        correctIndex: 0,
        explanation: 'Условие i > 0 всегда истинно при увеличении положительного i, пока не произойдет переполнение знакового int.',
      },
      {
        question: 'Какое значение будет иметь переменная i ПОСЛЕ завершения цикла: for (int i = 1; i <= 3; i++)?',
        options: [
          'Переменная i недоступна вне цикла (ее область видимости ограничена телом for)',
          '3',
          '4',
          '0',
        ],
        correctIndex: 0,
        explanation: 'Переменная, объявленная в секции инициализации for (int i = ...), существует только внутри этого цикла.',
      },
      {
        question: 'Как запустить цикл for в обратном порядке от 10 до 1?',
        options: [
          'for (int i = 10; i >= 1; i--)',
          'for (int i = 1; i <= 10; i--)',
          'for (int i = 10; i < 1; i++)',
          'reverse for (10..1)',
        ],
        correctIndex: 0,
        explanation: 'Стартуем с 10, проверяем условие i >= 1 и уменьшаем счетчик через i--.',
      },
      {
        question: 'Что делает оператор i += 2 в шаге цикла for?',
        options: [
          'Увеличивает счетчик на 2 на каждом шаге (перебирает числа через одно)',
          'Умножает счетчик на 2',
          'Сравнивает i с 2',
          'Вызывает ошибку',
        ],
        correctIndex: 0,
        explanation: 'i += 2 задает произвольный шаг итерации, равный 2.',
      },
      {
        question: 'Что такое ошибка Off-by-One?',
        options: [
          'Логическая ошибка на 1 итерацию (выполнение цикла на один раз больше или меньше нужного)',
          'Ошибка деления на единицу',
          'Ошибка выключения питания',
          'Ошибка клавиатуры',
        ],
        correctIndex: 0,
        explanation: 'Классическая ошибка путаницы между < и <=, приводящая к пропуску или лишнему шагу.',
      },
      {
        question: 'Можно ли опустить фигурные скобки {}, если в теле for всего одна инструкция?',
        options: [
          'Да, синтаксис C++ это разрешает, но скобки рекомендуются для надежности',
          'Нет, C++ запрещает это',
          'Только для циклов с числом шагов меньше 10',
          'Зависит от Windows',
        ],
        correctIndex: 0,
        explanation: 'Одиночная инструкция может выполняться без скобок, но наличие {} исключает ошибки добавления новых строк.',
      },
      {
        question: 'Чему равна сумма чисел от 1 до 4, посчитанная циклом?',
        options: ['10 (1 + 2 + 3 + 4 = 10)', '8', '12', '7'],
        correctIndex: 0,
        explanation: '1 + 2 = 3; 3 + 3 = 6; 6 + 4 = 10.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 10.1: Сумма квадратов чисел от 1 до N',
        difficulty: 'Базовый',
        description: 'Дано натуральное число N. Найдите сумму: 1² + 2² + 3² + ... + N².',
        inputFormat: 'Число N.',
        outputFormat: 'Сумма квадратов.',
        sample: '14',
      },
      {
        title: 'ДЗ 10.2: Степень числа A^B',
        difficulty: 'Средний',
        description: 'Даны два натуральных числа A и B. С помощью цикла for вычислите значение A в степени B: `A * A * ... * A` (B раз). Не используйте std::pow.',
        inputFormat: 'Два числа A и B.',
        outputFormat: 'Число A^B.',
        sample: '32',
      },
      {
        title: 'ДЗ 10.3: Числа Фибоначчи',
        difficulty: 'Повышенный',
        description: 'Последовательность Фибоначчи начинается с F(1)=1, F(2)=1, а каждое следующее равно сумме двух предыдущих: F(n) = F(n-1) + F(n-2). Выведите N-е число Фибоначчи.',
        inputFormat: 'Число N (от 1 до 40).',
        outputFormat: 'N-е число Фибоначчи.',
        sample: '8',
      },
    ],
    summary: {
      takeaways: [
        'Цикл for идеален, когда число повторений известно заранее.',
        'Инициализация выполняется 1 раз, условие проверяется перед каждой итерацией, шаг — после каждой.',
        'Переменные-накопители суммы инициализируют нулем (0), а произведения — единицей (1).',
        'Внимательно контролируйте границы диапазона (< против <=), чтобы избежать ошибок на единицу.',
      ],
      keyConstructs: [
        { construct: 'for (init; cond; step)', syntax: 'for (int i = 0; i < n; i++)', description: 'Цикл со счетчиком' },
        { construct: 'sum += i', syntax: 'sum += i;', description: 'Накопление суммы в цикле' },
        { construct: 'fact *= i', syntax: 'fact *= i;', description: 'Накопление произведения' },
      ],
      skillsChecklist: [
        'Умею организовывать цикл for с прямым и обратным направлением.',
        'Умею накапливать суммы, произведения и подсчитывать количество элементов.',
        'Понимаю область видимости переменной-счетчика внутри цикла.',
      ],
    },
  },

  // --- УРОК 11 ---
  {
    lessonNum: 11,
    weekIndex: 3,
    title: 'Урок 11. Циклы с условием while и do-while',
    shortDesc: 'Цикл с предусловием while. Цикл с постусловием do-while. Валидация ввода, обработка чисел неизвестной длины.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Разницу между циклом со счетчиком (for) и циклами с условием (while).',
        'Цикл с предусловием while: проверка ДО выполнения тела.',
        'Цикл с постусловием do-while: гарантированное выполнение тела минимум 1 раз.',
        'Паттерн поразрядной обработки целого числа любой длины через while (n > 0).',
        'Валидация пользовательского ввода и защита от некорректных данных.',
      ],
      skills: [
        'Выбор между for, while и do-while под конкретную задачу.',
        'Подсчет суммы и количества цифр в произвольном числе.',
        'Организация интерактивных диалогов с повторным запросом ввода.',
      ],
      competencies: [
        'Умение работать с процессами, количество шагов которых заранее неизвестно.',
        'Предотвращение зацикливаний программы.',
      ],
    },
    theorySections: [
      {
        id: 'sec-11-while-basic',
        title: '1. Цикл while (с предусловием)',
        content: `Когда число итераций **неизвестно заранее**, но известно условие продолжения, используется цикл **\`while\`**:
\`\`\`cpp
while (условие) {
    // Тело цикла
}
\`\`\`
Принцип работы:
1. Проверяется условие.
2. Если оно \`true\` — выполняется тело цикла.
3. Процесс повторяется, пока условие не станет \`false\`.
Если условие ложно с самого начала, тело цикла **не выполнится ни одного раза**.`,
      },
      {
        id: 'sec-11-do-while',
        title: '2. Цикл do-while (с постусловием)',
        content: `Цикл **\`do-while\`** отличается тем, что проверка условия находится **В КОНЦЕ**:
\`\`\`cpp
do {
    // Тело цикла
} while (условие);
\`\`\`
⚠️ **Главное свойство**: тело цикла гарантированно выполнится **минимум один раз**, даже если условие изначально ложно!

Идеален для повторного запроса ввода пароля или числа у пользователя.
*Обратите внимание на обязательную точку с запятой после скобки \`while(условие);\`!*`,
      },
      {
        id: 'sec-11-digits-pattern',
        title: '3. Классический паттерн разбора числа по цифрам',
        content: `Как узнать сумму цифр числа \`12345678\`? Мы не знаем, сколько в нем цифр, но знаем, что пока \`n > 0\`, у него есть цифры:
\`\`\`cpp
while (n > 0) {
    int digit = n % 10; // Взяли последнюю цифру
    sum += digit;
    n /= 10;            // Отрезали последнюю цифру
}
\`\`\`
Этот шаблон используется в сотнях олимпиадных и прикладных задач.`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Забытое изменение переменной условия (бесконечный цикл)',
        badCode: `int i = 1;\nwhile (i <= 5) {\n    std::cout << i; // Забыли i++!\n}`,
        goodCode: `int i = 1;\nwhile (i <= 5) {\n    std::cout << i;\n    i++; // Обязательно меняем i!\n}`,
        explanation: 'Если внутри цикла переменная условия не меняется, условие вечно остается true, и программа зависает.',
      },
      {
        title: 'Забытая точка с запятой в конце do-while',
        badCode: `do { ... } while (x > 0) // ОШИБКА: нужна точка с запятой!`,
        goodCode: `do { ... } while (x > 0);`,
        explanation: 'В отличие от обычного while, синтаксис do-while требует завершающей точки с запятой.',
      },
    ],
    teacherTips: [
      'Если программа зависла при тестировании — нажмите комбинацию клавиш Ctrl + C в терминале для принудительной остановки.',
      'Для обработки числа 0 в цикле разбора цифр используйте условие if (n == 0) отдельно, либо конструкцию do-while.',
    ],
    examples: [
      {
        id: 'ex-11-1',
        title: 'Пример 1. Постепенное уменьшение числа в цикле while',
        description: 'Деление числа пополам до тех пор, пока оно больше 1.',
        code: `#include <iostream>

int main() {
    int n = 64;

    while (n > 1) {
        std::cout << "Текущее значение: " << n << std::endl;
        n /= 2;
    }
    std::cout << "Итоговый остаток: " << n << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'while (n > 1)', explanation: 'Цикл продолжается, пока n строго больше 1.' },
          { line: 'n /= 2;', explanation: 'Деление числа на 2 на каждом шаге.' },
        ],
        output: `Текущее значение: 64\nТекущее значение: 32\nТекущее значение: 16\nТекущее значение: 8\nТекущее значение: 4\nТекущее значение: 2\nИтоговый остаток: 1`,
        whyItWorks: 'Число 64 уменьшается степенями двойки за 6 итераций.',
      },
      {
        id: 'ex-11-2',
        title: 'Пример 2. Сумма и количество цифр любого целого числа',
        description: 'Универсальный алгоритм поразрядного разбора через % 10 и / 10.',
        code: `#include <iostream>

int main() {
    int n = 4925;
    int sum = 0;
    int count = 0;

    int temp = n;
    while (temp > 0) {
        sum += temp % 10;
        count++;
        temp /= 10;
    }

    std::cout << "Число: " << n << std::endl;
    std::cout << "Количество цифр: " << count << std::endl;
    std::cout << "Сумма цифр: " << sum << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'sum += temp % 10;', explanation: 'Прибавляем последнюю цифру к сумме.' },
          { line: 'temp /= 10;', explanation: 'Отрезаем младший разряд числа.' },
        ],
        output: `Число: 4925\nКоличество цифр: 4\nСумма цифр: 20`,
        whyItWorks: '4 + 9 + 2 + 5 = 20, всего 4 цифры.',
      },
      {
        id: 'ex-11-3',
        title: 'Пример 3. Валидация ввода с помощью do-while',
        description: 'Гарантированный запрос положительного числа у пользователя.',
        code: `#include <iostream>

int main() {
    int age = 0;

    // Имитация: do-while повторяется, пока возраст неположительный
    do {
        age = 18; // В реальности здесь std::cin >> age;
    } while (age <= 0);

    std::cout << "Принятый корректный возраст: " << age << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'do { ... } while (age <= 0);', explanation: 'Тело выполняется минимум 1 раз, а при age <= 0 повторяется.' },
        ],
        output: 'Принятый корректный возраст: 18',
        whyItWorks: 'Постусловие позволяет сначала получить значение, а затем проверить его корректность.',
      },
      {
        id: 'ex-11-4',
        title: 'Пример 4. Разворот числа задом наперед (Reverse Number)',
        description: 'Преобразование числа 1234 в число 4321 с помощью арифметики.',
        code: `#include <iostream>

int main() {
    int n = 1234;
    int reversed = 0;

    while (n > 0) {
        int lastDigit = n % 10;
        reversed = reversed * 10 + lastDigit;
        n /= 10;
    }

    std::cout << "Развернутое число: " << reversed << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'reversed * 10 + lastDigit', explanation: 'Сдвигаем разряды влево умножением на 10 и приписываем новую цифру в конец.' },
        ],
        output: 'Развернутое число: 4321',
        whyItWorks: 'Последовательный перенос цифр формирует число в обратном порядке.',
      },
      {
        id: 'ex-11-5',
        title: 'Пример 5. Поиск наименьшей степени двойки, превосходящей N',
        description: 'Нахождение первого числа 2^k >= N.',
        code: `#include <iostream>

int main() {
    int n = 50;
    int power = 1;

    while (power < n) {
        power *= 2;
    }

    std::cout << "Наименьшая степень двойки >= " << n << " : " << power << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'power *= 2;', explanation: 'Удвоение числа на каждом шаге.' },
        ],
        output: 'Наименьшая степень двойки >= 50 : 64',
        whyItWorks: '1 -> 2 -> 4 -> 8 -> 16 -> 32 -> 64 (64 >= 50, цикл остановлен).',
      },
    ],
    practiceTasks: [
      {
        id: 't-11-1',
        difficulty: 'EASY',
        title: 'Задача 11.1: Список степеней двойки до N',
        description: 'Пользователь вводит число `N`. Выведите через пробел все точные степени двойки (1, 2, 4, 8, 16...), не превосходящие N.',
        inputFormat: 'Число N.',
        outputFormat: 'Степени двойки через пробел.',
        sampleCases: [{ input: '35', output: '1 2 4 8 16 32' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    int p = 1;\n    while (p <= n) {\n        std::cout << p << " ";\n        p *= 2;\n    }\n    std::cout << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '35', expectedOutput: '1 2 4 8 16 32', isHidden: false },
          { input: '16', expectedOutput: '1 2 4 8 16', isHidden: false },
        ],
      },
      {
        id: 't-11-2',
        difficulty: 'EASY',
        title: 'Задача 11.2: Подсчет цифр числа',
        description: 'Дано натуральное число `N`. Посчитайте, сколько цифр в его десятичной записи.',
        inputFormat: 'Одно натуральное число.',
        outputFormat: 'Количество цифр.',
        sampleCases: [{ input: '34825', output: '5' }, { input: '9', output: '1' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    int count = 0;\n    while (n > 0) {\n        count++;\n        n /= 10;\n    }\n    std::cout << count << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '34825', expectedOutput: '5', isHidden: false },
          { input: '9', expectedOutput: '1', isHidden: false },
        ],
      },
      {
        id: 't-11-3',
        difficulty: 'EASY',
        title: 'Задача 11.3: Сумма введенной последовательности до нуля',
        description: 'Программа считывает целые числа по очереди. Признаком окончания ввода является число 0. Посчитайте и выведите сумму всех введенных чисел (не считая завершающего нуля).',
        inputFormat: 'Последовательность целых чисел, заканчивающаяся 0.',
        outputFormat: 'Сумма чисел.',
        sampleCases: [{ input: '5 10 15 0', output: '30' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int x, sum = 0;\n    while (std::cin >> x && x != 0) {\n        sum += x;\n    }\n    std::cout << sum << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '5 10 15 0', expectedOutput: '30', isHidden: false },
          { input: '1 2 3 4 5 0', expectedOutput: '15', isHidden: false },
        ],
      },
      {
        id: 't-11-4',
        difficulty: 'MEDIUM',
        title: 'Задача 11.4: Сумма цифр произвольного числа',
        description: 'Дано неотрицательное целое число `N`. Найдите сумму его цифр.',
        inputFormat: 'Число N.',
        outputFormat: 'Сумма цифр.',
        sampleCases: [{ input: '1234', output: '10' }, { input: '999', output: '27' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    int sum = 0;\n    while (n > 0) {\n        sum += n % 10;\n        n /= 10;\n    }\n    std::cout << sum << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '1234', expectedOutput: '10', isHidden: false },
          { input: '999', expectedOutput: '27', isHidden: false },
        ],
      },
      {
        id: 't-11-5',
        difficulty: 'MEDIUM',
        title: 'Задача 11.5: Разворот числа',
        description: 'Дано натуральное число `N`. Выведите число, полученное выписыванием цифр исходного числа в обратном порядке.',
        inputFormat: 'Число N.',
        outputFormat: 'Развернутое число.',
        sampleCases: [{ input: '12345', output: '54321' }, { input: '407', output: '704' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    int rev = 0;\n    while (n > 0) {\n        rev = rev * 10 + n % 10;\n        n /= 10;\n    }\n    std::cout << rev << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '12345', expectedOutput: '54321', isHidden: false },
          { input: '407', expectedOutput: '704', isHidden: false },
        ],
      },
      {
        id: 't-11-6',
        difficulty: 'MEDIUM',
        title: 'Задача 11.6: Поиск максимальной цифры числа',
        description: 'Дано натуральное число. Найдите наибольшую цифру в его десятичной записи.',
        inputFormat: 'Число N.',
        outputFormat: 'Максимальная цифра.',
        sampleCases: [{ input: '3852', output: '8' }, { input: '901', output: '9' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    int mx = 0;\n    while (n > 0) {\n        int d = n % 10;\n        if (d > mx) mx = d;\n        n /= 10;\n    }\n    std::cout << mx << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '3852', expectedOutput: '8', isHidden: false },
          { input: '901', expectedOutput: '9', isHidden: false },
        ],
      },
      {
        id: 't-11-7',
        difficulty: 'HARD',
        title: 'Задача 11.7: Банковский вклад (сложные проценты)',
        description: 'Вкладчик положил в банк `X` рублей. Каждый год банк начисляет `P` процентов годовых (дробная часть отбрасывается каждый год: `X = X + (X * P) / 100`). Через сколько лет вклад составит не менее `Y` рублей?',
        inputFormat: 'Три числа: X, P, Y.',
        outputFormat: 'Количество лет.',
        sampleCases: [{ input: '100 10 200', output: '8' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int x, p, y;\n    std::cin >> x >> p >> y;\n    int years = 0;\n    while (x < y) {\n        x += (x * p) / 100;\n        years++;\n    }\n    std::cout << years << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '100 10 200', expectedOutput: '8', isHidden: false },
          { input: '50 20 100', expectedOutput: '4', isHidden: false },
        ],
      },
      {
        id: 't-11-8',
        difficulty: 'HARD',
        title: 'Задача 11.8: Алгоритм Евклида (НОД двух чисел)',
        description: 'Считайте два натуральных числа `A` и `B`. Найдите их наибольший общий делитель (НОД) по алгоритму Евклида: пока B != 0: `int temp = B; B = A % B; A = temp;`. Выведите НОД (число A).',
        inputFormat: 'Два числа A и B.',
        outputFormat: 'НОД(A, B).',
        sampleCases: [{ input: '28 35', output: '7' }, { input: '100 25', output: '25' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int a, b;\n    std::cin >> a >> b;\n    while (b != 0) {\n        int t = b;\n        b = a % b;\n        a = t;\n    }\n    std::cout << a << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '28 35', expectedOutput: '7', isHidden: false },
          { input: '100 25', expectedOutput: '25', isHidden: false },
        ],
      },
    ],
    quiz: [
      {
        question: 'В чем ключевое отличие цикла do-while от цикла while?',
        options: [
          'Тело do-while гарантированно выполнится хотя бы 1 раз, так как условие проверяется в конце',
          'do-while работает быстрее в 2 раза',
          'while работает только с целыми числами',
          'do-while не может быть бесконечным',
        ],
        correctIndex: 0,
        explanation: 'do-while — это цикл с постусловием, поэтому первая итерация выполняется до первой проверки.',
      },
      {
        question: 'Что произойдет, если условие в while(cond) ложно при первом входе?',
        options: [
          'Тело цикла не выполнится ни одного раза',
          'Тело выполнится 1 раз',
          'Ошибка времени выполнения',
          'Программа зависнет',
        ],
        correctIndex: 0,
        explanation: 'Цикл с предусловием while проверяет истинность до входа в тело.',
      },
      {
        question: 'Что выведет код: int x = 3; while(x > 0) { x--; } std::cout << x;?',
        options: ['0', '1', '-1', '3'],
        correctIndex: 0,
        explanation: 'Цикл прекратится, когда x станет равен 0, так как условие 0 > 0 станет ложным.',
      },
      {
        question: 'Как создать классический бесконечный цикл на основе while?',
        options: ['while (true) { ... }', 'while (0) { ... }', 'while () { ... }', 'infinite while'],
        correctIndex: 0,
        explanation: 'while(true) или while(1) создает цикл с постоянно истинным условием.',
      },
      {
        question: 'Какая пара операций используется для разбора десятичного числа по цифрам?',
        options: ['% 10 (взять цифру) и / 10 (отрезать цифру)', '+ 10 и - 10', '* 10 и / 10', '<< 1 и >> 1'],
        correctIndex: 0,
        explanation: 'Взятие остатка от 10 дает последнюю цифру, а целочисленное деление на 10 удаляет ее.',
      },
      {
        question: 'Чем обязательно должна заканчиваться строка с условием в цикле do { ... } while (cond)?',
        options: ['; (точкой с запятой)', 'Фигурной скобкой', 'Двоеточием', 'Ничем'],
        correctIndex: 0,
        explanation: 'Конструкция do-while завершается точкой с запятой: do { ... } while (cond);.',
      },
      {
        question: 'Когда предпочтительнее использовать while вместо for?',
        options: [
          'Когда заранее неизвестно, сколько именно шагов потребуется до достижения цели',
          'Когда нужно напечатать числа от 1 до 100',
          'Всегда, for устарел',
          'Только при работе со строками',
        ],
        correctIndex: 0,
        explanation: 'while идеален для событийных процессов, считывания до конца файла или математической сходимости.',
      },
      {
        question: 'Что произойдет, если условие while(n > 0) проверяет n, но внутри n не уменьшается?',
        options: [
          'Программа войдет в бесконечный цикл (зависнет)',
          'Компилятор автоматически уменьшит n',
          'Цикл сам прервется через 100 итераций',
          'Компьютер перезагрузится',
        ],
        correctIndex: 0,
        explanation: 'Отсутствие изменения переменной условия — главная причина зависания программ.',
      },
      {
        question: 'Сколько раз выполнится цикл: int a = 5; do { a++; } while (a < 5);?',
        options: ['Ровно 1 раз (после этого a станет 6, и условие 6 < 5 будет ложно)', '0 раз', '5 раз', 'Бесконечно'],
        correctIndex: 0,
        explanation: 'do-войдет в тело безусловно, сделает a = 6, проверит 6 < 5 (ложь) и завершится.',
      },
      {
        question: 'Какой алгоритм традиционно реализуется через while (b != 0)?',
        options: [
          'Алгоритм Евклида для поиска наибольшего общего делителя (НОД)',
          'Быстрая сортировка',
          'Двоичный поиск',
          'Шифрование данных',
        ],
        correctIndex: 0,
        explanation: 'Алгоритм Евклида циклически вычисляет a % b, пока остаток b не обнулится.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 11.1: Количество четных цифр числа',
        difficulty: 'Базовый',
        description: 'Дано натуральное число N. Посчитайте, сколько в нем четных цифр (2, 4, 6, 8, 0).',
        inputFormat: 'Число N.',
        outputFormat: 'Количество четных цифр.',
        sample: '3',
      },
      {
        title: 'ДЗ 11.2: Двоичная запись числа',
        difficulty: 'Средний',
        description: 'Переведите натуральное десятичное число N в двоичную систему счисления, последовательно собирая остатки от деления на 2 (n % 2 и n /= 2). Выведите двоичный код.',
        inputFormat: 'Число N.',
        outputFormat: 'Двоичное число.',
        sample: '1101',
      },
      {
        title: 'ДЗ 11.3: Число-палиндром',
        difficulty: 'Повышенный',
        description: 'Число называется палиндромом, если оно читается одинаково слева направо и справа налево (например, 12321). Проверьте число N на палиндром. Выведите `YES` или `NO`.',
        inputFormat: 'Число N.',
        outputFormat: '`YES` или `NO`.',
        sample: 'YES',
      },
    ],
    summary: {
      takeaways: [
        'Цикл while проверяет условие до выполнения тела и может не выполниться ни разу.',
        'Цикл do-while проверяет условие после выполнения тела и выполняется минимум 1 раз.',
        'Поразрядная обработка чисел через while (n > 0) с операциями % 10 и / 10 — фундаментальный алгоритм.',
        'Всегда следите за тем, чтобы условие выхода из цикла гарантированно достигалось.',
      ],
      keyConstructs: [
        { construct: 'while (cond) { ... }', syntax: 'while (n > 0) { ... }', description: 'Цикл с предусловием' },
        { construct: 'do { ... } while (cond);', syntax: 'do { ... } while (x <= 0);', description: 'Цикл с постусловием' },
      ],
      skillsChecklist: [
        'Умею выбирать между for, while и do-while.',
        'Умею разбирать числа любой длины по отдельным цифрам.',
        'Умею организовывать валидацию пользовательских данных.',
      ],
    },
  },

  // --- УРОК 12 ---
  {
    lessonNum: 12,
    weekIndex: 3,
    title: 'Урок 12. Управление циклами: break, continue и вложенные циклы',
    shortDesc: 'Досрочный выход break, переход к следующей итерации continue. Вложенные циклы, таблицы, матрицы, геометрические паттерны.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Как работает оператор break: мгновенный выход из текущего цикла.',
        'Как работает оператор continue: пропуск остатка тела и переход к следующей итерации.',
        'Принцип работы вложенных циклов (цикл внутри цикла).',
        'Построение двумерных координатных сеток, таблиц умножения и геометрических фигур.',
        'Анализ количества операций во вложенных циклах (N * M).',
      ],
      skills: [
        'Прерывание долгих вычислений при досрочном нахождении ответа (оптимизация).',
        'Пропуск нежелательных значений с помощью continue.',
        'Генерация прямоугольных, треугольных и шахматных двумерных узоров в консоли.',
      ],
      competencies: [
        'Понимание двумерных структур данных и вложенных итераций.',
        'Базовая подготовка к изучению двумерных массивов (матриц).',
      ],
    },
    theorySections: [
      {
        id: 'sec-12-break-continue',
        title: '1. Операторы break и continue',
        content: `C++ предоставляет два оператора для тонкого управления ходом цикла:

1. **\`break\` (прервать)**:
   - Немедленно завершает работу **самого внутреннего** цикла.
   - Управление передается на первую строчку кода сразу после закрывающей скобки цикла.
   - Используется, когда нужный элемент уже найден и дальнейший перебор бессмысленен.

2. **\`continue\` (продолжить)**:
   - Немедленно завершает **текущую итерацию**.
   - Оставшаяся часть тела цикла пропускается.
   - В цикле \`for\` выполняется шаг (\`i++\`), после чего проверяется условие следующего шага.`,
      },
      {
        id: 'sec-12-nested-loops',
        title: '2. Вложенные циклы (Nested Loops)',
        content: `**Вложенный цикл** — это цикл, расположенный внутри тела другого цикла.

\`\`\`cpp
for (int i = 0; i < 3; i++) {       // Внешний цикл (строки)
    for (int j = 0; j < 5; j++) {   // Внутренний цикл (столбцы)
        std::cout << "*";
    }
    std::cout << "\\n";             // Перенос строки после завершения строки
}
\`\`\`
Принцип работы:
- На **каждый 1 шаг** внешнего цикла внутренний цикл выполняет **ВСЕ свои шаги от начала до конца**.
- Если внешний цикл делает 3 шага, а внутренний 5 — всего тело внутреннего цикла выполнится \`3 * 5 = 15\` раз!`,
      },
      {
        id: 'sec-12-break-in-nested',
        title: '3. Особенность break во вложенных циклах',
        content: `⚠️ **Важнейшее правило**: оператор \`break\` прерывает **ТОЛЬКО ТОТ ЦИКЛ, ВНУТРИ КОТОРОГО ОН НАХОДИТСЯ**.

Если вы вызовете \`break\` во внутреннем цикле, внешний цикл продолжит крутиться как ни в чем не бывало. Чтобы выйти сразу из обоих циклов, используют булев флаг (\`bool found = false;\`) либо оператор \`return\`.`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Использование одинакового имени счетчика (i) во внешнем и внутреннем цикле',
        badCode: `for (int i = 0; i < 5; i++) {\n    for (int i = 0; i < 5; i++) { ... } // ОШИБКА: сокрытие переменной!\n}`,
        goodCode: `for (int i = 0; i < 5; i++) {\n    for (int j = 0; j < 5; j++) { ... } // ПРАВИЛЬНО: i и j\n}`,
        explanation: 'Внутренняя переменная i перекроет внешнюю, и внешний цикл сломается. Всегда используйте разные имена: i, j, k.',
      },
      {
        title: 'Забытый перевод строки после внутреннего цикла',
        badCode: `for (int i = 0; i < 3; i++) {\n    for (int j = 0; j < 3; j++) std::cout << "*";\n    // Забыли std::cout << "\\n"; — все звездочки сольются в одну строку!\n}`,
        goodCode: `for (int i = 0; i < 3; i++) {\n    for (int j = 0; j < 3; j++) std::cout << "*";\n    std::cout << "\\n";\n}`,
        explanation: 'Чтобы получилась двумерная таблица или сетка, после каждого ряда необходим перенос строки.',
      },
    ],
    teacherTips: [
      'Мысленно ассоциируйте счетчик i со строками (вертикаль), а счетчик j — со столбцами (горизонталь).',
      'Не злоупотребляйте break без необходимости — код с явным условием в заголовке цикла for/while легче читать.',
    ],
    examples: [
      {
        id: 'ex-12-1',
        title: 'Пример 1. Досрочный выход с помощью break (Поиск числа)',
        description: 'Поиск первого числа в диапазоне, которое делится на 7 и на 11.',
        code: `#include <iostream>

int main() {
    int target = -1;

    for (int i = 1; i <= 1000; i++) {
        if (i % 7 == 0 && i % 11 == 0) {
            target = i;
            break; // Нашли число 77, дальше крутить цикл незачем!
        }
    }

    std::cout << "Первое число, кратное 7 и 11: " << target << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'break;', explanation: 'Мгновенно останавливает цикл for на числе 77.' },
        ],
        output: 'Первое число, кратное 7 и 11: 77',
        whyItWorks: 'Цикл остановился на 77-й итерации, сэкономив 923 пустых прогона процессора.',
      },
      {
        id: 'ex-12-2',
        title: 'Пример 2. Пропуск нечетных чисел через continue',
        description: 'Вывод только четных чисел с помощью оператора continue.',
        code: `#include <iostream>

int main() {
    for (int i = 1; i <= 10; i++) {
        if (i % 2 != 0) {
            continue; // Нечетное число — пропускаем остаток тела!
        }
        std::cout << i << " ";
    }
    std::cout << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'continue;', explanation: 'Передает управление на шаг i++, минуя команду вывода cout.' },
        ],
        output: '2 4 6 8 10',
        whyItWorks: 'Нечетные числа отбрасываются, выводятся только четные.',
      },
      {
        id: 'ex-12-3',
        title: 'Пример 3. Таблица умножения Пифагора (Вложенные циклы)',
        description: 'Генерация двумерной таблицы умножения от 1 до 5.',
        code: `#include <iostream>

int main() {
    for (int i = 1; i <= 5; i++) {
        for (int j = 1; j <= 5; j++) {
            std::cout << i * j << "\t";
        }
        std::cout << "\n"; // Перенос строки в конце каждого ряда
    }
    return 0;
}`,
        explanationLines: [
          { line: 'for (int i = 1; i <= 5; i++)', explanation: 'Внешний цикл задает номер строки (множитель 1).' },
          { line: 'for (int j = 1; j <= 5; j++)', explanation: 'Внутренний цикл пробегает колонки (множитель 2).' },
        ],
        output: `1\t2\t3\t4\t5\t\n2\t4\t6\t8\t10\t\n3\t6\t9\t12\t15\t\n4\t8\t12\t16\t20\t\n5\t10\t15\t20\t25\t`,
        whyItWorks: 'Перемножение индексов i * j формирует таблицу Пифагора.',
      },
      {
        id: 'ex-12-4',
        title: 'Пример 4. Треугольник из звездочек переменной длины',
        description: 'Внутренний цикл зависит от счетчика внешнего цикла: j <= i.',
        code: `#include <iostream>

int main() {
    int height = 5;

    for (int i = 1; i <= height; i++) {
        for (int j = 1; j <= i; j++) {
            std::cout << "*";
        }
        std::cout << "\n";
    }
    return 0;
}`,
        explanationLines: [
          { line: 'j <= i', explanation: 'Количество звездочек в строке равно номеру текущей строки i.' },
        ],
        output: `*\n**\n***\n****\n*****`,
        whyItWorks: 'В 1-й строке 1 звездочка, во 2-й — две, в 5-й — пять.',
      },
      {
        id: 'ex-12-5',
        title: 'Пример 5. Поиск простых чисел в диапазоне (Решето)',
        description: 'Вложенный цикл для проверки простоты каждого числа от 2 до 20.',
        code: `#include <iostream>

int main() {
    std::cout << "Простые числа до 20: ";

    for (int n = 2; n <= 20; n++) {
        bool isPrime = true;
        for (int d = 2; d * d <= n; d++) {
            if (n % d == 0) {
                isPrime = false;
                break; // Нашли делитель — число составное
            }
        }
        if (isPrime) {
            std::cout << n << " ";
        }
    }
    std::cout << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'break;', explanation: 'Прерывает внутренний цикл проверки делителей сразу при нахождении первого делителя.' },
        ],
        output: 'Простые числа до 20: 2 3 5 7 11 13 17 19',
        whyItWorks: 'Комбинация вложенного перебора и раннего выхода эффективно отбирает простые числа.',
      },
    ],
    practiceTasks: [
      {
        id: 't-12-1',
        difficulty: 'EASY',
        title: 'Задача 12.1: Прямоугольник из звездочек N x M',
        description: 'Даны два числа: `N` (высота, строки) и `M` (ширина, столбцы). Выведите прямоугольник из символов `*`.',
        inputFormat: 'Два числа N и M.',
        outputFormat: 'N строк по M звездочек.',
        sampleCases: [{ input: '3 4', output: `****\n****\n****` }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n, m;\n    std::cin >> n >> m;\n    // Вложенные циклы for\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n\nint main() {\n    int n, m;\n    std::cin >> n >> m;\n    for (int i = 0; i < n; i++) {\n        for (int j = 0; j < m; j++) {\n            std::cout << "*";\n        }\n        std::cout << "\\n";\n    }\n    return 0;\n}`,
        testCases: [
          { input: '3 4', expectedOutput: `****\n****\n****`, isHidden: false },
          { input: '2 3', expectedOutput: `***\n***`, isHidden: false },
        ],
      },
      {
        id: 't-12-2',
        difficulty: 'EASY',
        title: 'Задача 12.2: Пропуск чисел, кратных 3',
        description: 'Выведите числа от 1 до `N` через пробел, но числа, делящиеся на 3, пропустите с помощью `continue`.',
        inputFormat: 'Число N.',
        outputFormat: 'Числа без кратных 3 через пробел.',
        sampleCases: [{ input: '10', output: '1 2 4 5 7 8 10' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    // Ваш код с continue\n    return 0;\n}`,
        testCases: [
          { input: '10', expectedOutput: '1 2 4 5 7 8 10', isHidden: false },
          { input: '6', expectedOutput: '1 2 4 5', isHidden: false },
        ],
      },
      {
        id: 't-12-3',
        difficulty: 'EASY',
        title: 'Задача 12.3: Первое число больше 100, кратное K',
        description: 'Пользователь вводит число `K`. Найдите наименьшее целое число строго больше 100, которое делится нацело на K. Используйте цикл с `break`.',
        inputFormat: 'Число K.',
        outputFormat: 'Первое число > 100, кратное K.',
        sampleCases: [{ input: '17', output: '102' }, { input: '25', output: '125' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int k;\n    std::cin >> k;\n    for (int i = 101; ; i++) {\n        if (i % k == 0) {\n            std::cout << i << std::endl;\n            break;\n        }\n    }\n    return 0;\n}`,
        testCases: [
          { input: '17', expectedOutput: '102', isHidden: false },
          { input: '25', expectedOutput: '125', isHidden: false },
        ],
      },
      {
        id: 't-12-4',
        difficulty: 'MEDIUM',
        title: 'Задача 12.4: Треугольник из чисел',
        description: 'Дано число `N`. Выведите треугольник высотой N, где в i-й строке числа от 1 до i через пробел:\n1\n1 2\n1 2 3',
        inputFormat: 'Число N.',
        outputFormat: 'N строк.',
        sampleCases: [{ input: '3', output: `1\n1 2\n1 2 3` }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    // Ваш код\n    return 0;\n}`,
        testCases: [
          { input: '3', expectedOutput: `1\n1 2\n1 2 3`, isHidden: false },
          { input: '4', expectedOutput: `1\n1 2\n1 2 3\n1 2 3 4`, isHidden: false },
        ],
      },
      {
        id: 't-12-5',
        difficulty: 'MEDIUM',
        title: 'Задача 12.5: Шахматная доска N x N',
        description: 'Выведите шахматное поле размером N на N из символов `#` и `.`. Верхний левый угол всегда `#`. Если `(i + j) % 2 == 0` — символ `#`, иначе `.`.',
        inputFormat: 'Число N.',
        outputFormat: 'N строк по N символов.',
        sampleCases: [{ input: '3', output: `#.#\n.#.\n#.#` }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    // Ваш код\n    return 0;\n}`,
        testCases: [
          { input: '3', expectedOutput: `#.#\n.#.\n#.#`, isHidden: false },
          { input: '4', expectedOutput: `#.#.\n.#.#\n#.#.\n.#.#`, isHidden: false },
        ],
      },
      {
        id: 't-12-6',
        difficulty: 'MEDIUM',
        title: 'Задача 12.6: Таблица сложения N x N',
        description: 'Выведите таблицу сумм размером N на N, где элемент на пересечении строки i и столбца j (от 1 до N) равен `i + j` через табуляцию.',
        inputFormat: 'Число N.',
        outputFormat: 'N строк с табуляцией.',
        sampleCases: [{ input: '3', output: `2\t3\t4\t\n3\t4\t5\t\n4\t5\t6\t` }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    for (int i = 1; i <= n; i++) {\n        for (int j = 1; j <= n; j++) {\n            std::cout << i + j << "\\t";\n        }\n        std::cout << "\\n";\n    }\n    return 0;\n}`,
        testCases: [
          { input: '3', expectedOutput: `2\t3\t4\t\n3\t4\t5\t\n4\t5\t6\t`, isHidden: false },
          { input: '2', expectedOutput: `2\t3\t\n3\t4\t`, isHidden: false },
        ],
      },
      {
        id: 't-12-7',
        difficulty: 'HARD',
        title: 'Задача 12.7: Рамка из символов с пустотой внутри',
        description: 'Даны N и M. Нарисуйте полую рамку: границы из звездочек `*`, а внутри пробелы.',
        inputFormat: 'Числа N (строки) и M (столбцы).',
        outputFormat: 'Полая рамка N x M.',
        sampleCases: [{ input: '4 5', output: `*****\n*   *\n*   *\n*****` }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n, m;\n    std::cin >> n >> m;\n    for (int i = 0; i < n; i++) {\n        for (int j = 0; j < m; j++) {\n            if (i == 0 || i == n - 1 || j == 0 || j == m - 1) std::cout << "*";\n            else std::cout << " ";\n        }\n        std::cout << "\\n";\n    }\n    return 0;\n}`,
        testCases: [
          { input: '4 5', expectedOutput: `*****\n*   *\n*   *\n*****`, isHidden: false },
          { input: '3 3', expectedOutput: `***\n* *\n***`, isHidden: false },
        ],
      },
      {
        id: 't-12-8',
        difficulty: 'HARD',
        title: 'Задача 12.8: Печать всех простых чисел до N',
        description: 'Дано число `N >= 2`. Выведите через пробел все простые числа от 2 до N включительно с помощью вложенных циклов.',
        inputFormat: 'Число N.',
        outputFormat: 'Простые числа через пробел.',
        sampleCases: [{ input: '15', output: '2 3 5 7 11 13' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    for (int i = 2; i <= n; i++) {\n        bool prime = true;\n        for (int d = 2; d * d <= i; d++) {\n            if (i % d == 0) { prime = false; break; }\n        }\n        if (prime) std::cout << i << " ";\n    }\n    std::cout << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '15', expectedOutput: '2 3 5 7 11 13', isHidden: false },
          { input: '10', expectedOutput: '2 3 5 7', isHidden: false },
        ],
      },
    ],
    quiz: [
      {
        question: 'Что делает оператор break внутри цикла?',
        options: [
          'Мгновенно прерывает выполнение самого внутреннего цикла',
          'Переходит к следующей итерации',
          'Перезапускает программу с начала',
          'Удаляет переменную счетчика',
        ],
        correctIndex: 0,
        explanation: 'break выходит из текущего цикла и передает управление на следующую за ним инструкцию.',
      },
      {
        question: 'В чем отличие оператора continue от break?',
        options: [
          'continue пропускает только текущую итерацию и продолжает цикл, а break завершает цикл целиком',
          'Разницы нет, это синонимы',
          'continue работает только во вложенных циклах',
          'continue закрывает файл',
        ],
        correctIndex: 0,
        explanation: 'continue прерывает текущий проход тела и сразу переходит к следующему шагу цикла.',
      },
      {
        question: 'Сколько раз суммарно выполнится внутреннее тело при: for (int i=0; i<4; i++) for (int j=0; j<5; j++) { ... }?',
        options: ['20 раз (4 * 5 = 20)', '9 раз', '4 раза', '5 раз'],
        correctIndex: 0,
        explanation: 'На каждый из 4 шагов внешнего цикла внутренний цикл делает 5 шагов: 4 * 5 = 20 итераций.',
      },
      {
        question: 'Если вызвать break во внутреннем цикле, что произойдет с внешним циклом?',
        options: [
          'Внешний цикл продолжит работу на следующей своей итерации',
          'Оба цикла остановятся одновременно',
          'Программа завершится аварийно',
          'Внешний цикл сбросит счетчик в 0',
        ],
        correctIndex: 0,
        explanation: 'В C++ break действует только на один уровень вложенности вверх — на тот цикл, где он вызван.',
      },
      {
        question: 'Что выведет код: for (int i=1; i<=3; i++) { if (i==2) continue; std::cout << i; }?',
        options: ['13', '123', '1', '2'],
        correctIndex: 0,
        explanation: 'При i=2 сработает continue, минуя cout. Выведутся только числа 1 и 3.',
      },
      {
        question: 'Почему во вложенных циклах нельзя использовать одинаковое имя переменной (например, int i)?',
        options: [
          'Внутреннее i скроет внешнее, и управление внешним циклом нарушится',
          'Компилятор автоматически переименует их',
          'Это разрешено и приветствуется',
          'Код будет работать быстрее',
        ],
        correctIndex: 0,
        explanation: 'Конфликт имен во вложенных областях видимости приводит к логическим сбоям управления циклами.',
      },
      {
        question: 'Зачем после внутреннего цикла вывода столбцов строки ставят команду std::cout << "\\n";?',
        options: [
          'Чтобы перенести каретку на новую строку для печати следующего ряда таблицы',
          'Чтобы очистить память видеокарты',
          'Для ускорения компилятора',
          'Это необязательное действие',
        ],
        correctIndex: 0,
        explanation: 'Без переноса строки все ряды таблицы выведутся в одну бесконечную горизонтальную линию.',
      },
      {
        question: 'Что произойдет, если в бесконечном цикле while (true) не будет инструкции break или return?',
        options: [
          'Программа зависнет и будет работать бесконечно, загружая ядро процессора на 100%',
          'Операционная система закроет программу через 5 секунд',
          'Компилятор не скомпилирует такой код',
          'Программа вернет 0',
        ],
        correctIndex: 0,
        explanation: 'Бесконечный цикл без точек выхода приводит к зависанию процесса.',
      },
      {
        question: 'Какое условие j описывает треугольник, где число символов в строке равно ее номеру i?',
        options: ['j <= i', 'j <= 5', 'j == i', 'j > i'],
        correctIndex: 0,
        explanation: 'Условие j <= i заставляет внутренний цикл выполнять ровно i итераций в строке с номером i.',
      },
      {
        question: 'Как досрочно выйти из двух вложенных циклов одновременно?',
        options: [
          'Использовать булевый флаг проверки (bool stop = false;) либо return',
          'Написать break break;',
          'Написать super_break;',
          'В C++ это невозможно',
        ],
        correctIndex: 0,
        explanation: 'Традиционный способ в C++ — установка булевой переменной-флага либо вынос в отдельную функцию с return.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 12.1: Симметричная елочка из звездочек',
        difficulty: 'Базовый',
        description: 'Пользователь вводит высоту елочки H. Выведите центрированную пирамиду:\n  *\n ***\n*****',
        inputFormat: 'Число H.',
        outputFormat: 'H строк с пробелами и звездочками.',
        sample: '  *\n ***\n*****',
      },
      {
        title: 'ДЗ 12.2: Таблица Пифагора N x N с красивыми границами',
        difficulty: 'Средний',
        description: 'Сформируйте таблицу умножения размером N на N, разделяя числа вертикальной чертой `|`.',
        inputFormat: 'Число N.',
        outputFormat: 'Таблица умножения.',
        sample: '1 | 2 | 3\n2 | 4 | 6\n3 | 6 | 9',
      },
      {
        title: 'ДЗ 12.3: Крестик X из звездочек',
        difficulty: 'Повышенный',
        description: 'Дано нечетное число N (размер сетки). Нарисуйте символ X: звездочки стоят на главной диагонали (`i == j`) и побочной диагонали (`i + j == N - 1`).',
        inputFormat: 'Нечетное число N (например 5).',
        outputFormat: 'Сетка N x N со звездочками.',
        sample: '*   *\n * * \n  *  \n * * \n*   *',
      },
    ],
    summary: {
      takeaways: [
        'break досрочно завершает выполнение цикла, continue переходит к следующей итерации.',
        'break прерывает только тот цикл, в котором непосредственно вызван.',
        'Вложенные циклы позволяют обрабатывать двумерные пространства (строки и столбцы, сетки, матрицы).',
        'Количество операций во вложенных циклах перемножается: N * M.',
      ],
      keyConstructs: [
        { construct: 'break;', syntax: 'if (found) break;', description: 'Мгновенный выход из текущего цикла' },
        { construct: 'continue;', syntax: 'if (skip) continue;', description: 'Пропуск текущей итерации' },
        { construct: 'Вложенный for', syntax: 'for (int i=0; i<N; i++) for (int j=0; j<M; j++)', description: 'Двумерный перебор' },
      ],
      skillsChecklist: [
        'Умею оптимизировать переборные алгоритмы с помощью break.',
        'Умею фильтровать итерации с continue.',
        'Умею генерировать двумерные узоры и таблицы во вложенных циклах.',
      ],
    },
  },
];

