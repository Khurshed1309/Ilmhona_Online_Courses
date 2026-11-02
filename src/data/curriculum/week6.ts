import { LessonData } from './types';

export const week6Lessons: LessonData[] = [
  // --- УРОК 16 ---
  {
    lessonNum: 16,
    weekIndex: 5,
    title: 'Урок 16. Статические массивы и индексация с нуля',
    shortDesc: 'Одномерные статические массивы, выделение памяти, индексация 0..N-1. Катастрофа выхода за границы (Buffer Overflow).',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Что такое массив и как он решает проблему хранения сотен однотипных значений.',
        'Синтаксис объявления и списочной инициализации массива: int arr[5] = {1, 2, 3, 4, 5};.',
        'Устройство массива в памяти: единый непрерывный блок байт, адресная арифметика.',
        'Индексация с нуля: почему первый элемент имеет индекс 0, а последний N-1.',
        'Опаснейшая ошибка C++: выход за границы массива (Buffer Overflow / Segmentation Fault).',
      ],
      skills: [
        'Создание, инициализация и заполнение массивов данными.',
        'Обход массива в прямом и обратном направлении с помощью цикла for.',
        'Чтение и модификация элементов по индексу.',
      ],
      competencies: [
        'Понимание непрерывных структур данных в физической оперативной памяти.',
        'Осознание важности контроля границ коллекций.',
      ],
    },
    theorySections: [
      {
        id: 'sec-16-arrays-concept',
        title: '1. Понятие массива и его структура в памяти',
        content: `**Массив** — это структура данных фиксированного размера, содержащая последовательность элементов **одного и того же типа**, расположенных в оперативной памяти **друг за другом без промежутков**.

Представьте себе 5 отдельных переменных: \`int a1, a2, a3, a4, a5;\`. Работать с ними в цикле невозможно!
Массив решает эту проблему:
\`\`\`cpp
int scores[5] = {95, 88, 72, 100, 84};
\`\`\`
В памяти выделяется ровно \`5 * 4 = 20 байт\` подряд.`,
      },
      {
        id: 'sec-16-zero-indexing',
        title: '2. Почему индексация начинается с 0?',
        content: `В C++ имя массива \`scores\` фактически является адресом его первого элемента.
**Индекс** — это не порядковый номер, а **СМЕЩЕНИЕ (Offset)** от начала массива:
- Первый элемент смещен на \`0\` элементов от начала: \`scores[0]\`.
- Второй элемент смещен на \`1\` элемент: \`scores[1]\`.
- Последний (5-й) элемент смещен на \`4\` элемента: \`scores[4]\`.

⚠️ **Запомните**: В массиве размера \`N\` допустимы индексы строго от \`0\` до \`N - 1\`!`,
      },
      {
        id: 'sec-16-buffer-overflow',
        title: '3. Выход за границы массива (Out of Bounds)',
        content: `В отличие от языков Java, Python или C#, компилятор C++ ради максимальной скорости **НЕ ПРОВЕРЯЕТ** выход за границы массива!

Если у вас массив на 5 элементов (\`int a[5]\`), и вы напишете:
\`\`\`cpp
a[10] = 999; // КАТАСТРОФА!
\`\`\`
Программа запишет число 999 в чужую ячейку памяти! Это может:
- Повредить значения соседних переменных.
- Вызвать немедленное аварийное падение программы (Segmentation Fault / Access Violation).
- Создать критическую уязвимость безопасности.

Всегда контролируйте, чтобы индекс \`i\` в цикле строго удовлетворял: \`0 <= i < N\`.`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Попытка обратиться к элементу с индексом N',
        badCode: `int arr[5];\narr[5] = 10; // ОШИБКА: в массиве размера 5 индексы только 0, 1, 2, 3, 4!`,
        goodCode: `int arr[5];\narr[4] = 10; // Последний элемент`,
        explanation: 'Индекс arr[N] указывает за пределы выделенного массива на чужую память.',
      },
      {
        title: 'Задание переменного размера массива в обычном C++',
        badCode: `int n; std::cin >> n; int arr[n]; // ОШИБКА в стандарте C++: размер массива должен быть константой!`,
        goodCode: `const int MAX_SIZE = 100;\nint arr[MAX_SIZE];`,
        explanation: 'Статические массивы в стандарте ISO C++ требуют константного размера, известного на этапе компиляции.',
      },
    ],
    teacherTips: [
      'Чтобы обнулить весь массив при создании, напишите: int arr[100] = {0};',
      'Для безопасного обхода массива всегда пишите цикл: for (int i = 0; i < N; i++). Строгий знак < N защитит от выхода за пределы.',
    ],
    examples: [
      {
        id: 'ex-16-1',
        title: 'Пример 1. Создание массива и вывод элементов на экран',
        description: 'Инициализация списка и печать с помощью цикла for.',
        code: `#include <iostream>

int main() {
    // Массив из 5 оценок
    int grades[5] = {5, 4, 5, 3, 4};

    std::cout << "Оценки студента: ";
    for (int i = 0; i < 5; i++) {
        std::cout << grades[i] << " ";
    }
    std::cout << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'int grades[5] = {5, 4, 5, 3, 4};', explanation: 'Списочная инициализация массива фиксированного размера 5.' },
          { line: 'grades[i]', explanation: 'Доступ к элементу по текущему значению индекса i.' },
        ],
        output: 'Оценки студента: 5 4 5 3 4',
        whyItWorks: 'Цикл последовательно читает ячейки grades[0]..grades[4].',
      },
      {
        id: 'ex-16-2',
        title: 'Пример 2. Ввод массива с клавиатуры',
        description: 'Заполнение массива пользовательскими данными через std::cin.',
        code: `#include <iostream>

int main() {
    const int SIZE = 4;
    int numbers[SIZE];

    // Заполнение
    for (int i = 0; i < SIZE; i++) {
        std::cin >> numbers[i];
    }

    // Вывод в обратном порядке
    std::cout << "В обратном порядке: ";
    for (int i = SIZE - 1; i >= 0; i--) {
        std::cout << numbers[i] << " ";
    }
    std::cout << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'std::cin >> numbers[i];', explanation: 'Каждый элемент считывается напрямую в свою ячейку массива.' },
          { line: 'int i = SIZE - 1; i >= 0; i--', explanation: 'Цикл разворачивает последовательность от последнего индекса к нулевому.' },
        ],
        output: 'В обратном порядке: 40 30 20 10',
        whyItWorks: 'Индексация с обратным шагом i-- обходит ячейки памяти справа налево.',
      },
      {
        id: 'ex-16-3',
        title: 'Пример 3. Изменение элементов массива (умножение на 2)',
        description: 'Модификация содержимого массива на месте.',
        code: `#include <iostream>

int main() {
    int data[4] = {10, 20, 30, 40};

    // Удваиваем каждый элемент
    for (int i = 0; i < 4; i++) {
        data[i] *= 2;
    }

    // Печатаем результат
    for (int i = 0; i < 4; i++) {
        std::cout << data[i] << " ";
    }
    std::cout << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'data[i] *= 2;', explanation: 'Значение ячейки data[i] считывается, умножается на 2 и перезаписывается.' },
        ],
        output: '20 40 60 80',
        whyItWorks: 'Массивы в C++ являются полностью изменяемыми (mutable).',
      },
      {
        id: 'ex-16-4',
        title: 'Пример 4. Определение размера массива через sizeof',
        description: 'Автоматический подсчет количества элементов.',
        code: `#include <iostream>

int main() {
    double weights[] = {70.5, 65.2, 82.0, 91.4, 58.9};

    // Общий размер массива в байтах делим на размер одного элемента
    int count = sizeof(weights) / sizeof(weights[0]);

    std::cout << "Количество элементов в массиве: " << count << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'sizeof(weights) / sizeof(weights[0])', explanation: 'Идиома вычисления емкости массива: 40 байт / 8 байт = 5 элементов.' },
        ],
        output: 'Количество элементов в массиве: 5',
        whyItWorks: 'sizeof вычисляет точный размер массива на этапе сборки.',
      },
      {
        id: 'ex-16-5',
        title: 'Пример 5. Передача массива в функцию',
        description: 'Массивы всегда передаются в функции как указатель на первый элемент.',
        code: `#include <iostream>

void printArray(const int arr[], int size) {
    for (int i = 0; i < size; i++) {
        std::cout << arr[i] << " ";
    }
    std::cout << std::endl;
}

int main() {
    int values[3] = {100, 200, 300};
    printArray(values, 3);
    return 0;
}`,
        explanationLines: [
          { line: 'const int arr[], int size', explanation: 'Массив передается вместе с отдельной переменной размера size.' },
        ],
        output: '100 200 300',
        whyItWorks: 'В C++ функция не знает размер переданного массива, поэтому размер всегда передается отдельным аргументом.',
      },
    ],
    practiceTasks: [
      {
        id: 't-16-1',
        difficulty: 'EASY',
        title: 'Задача 16.1: Печать массива через дефис',
        description: 'Считайте размер N (N <= 100) и N целых чисел. Выведите элементы массива через дефис `-` (например `1-2-3-4`). В конце строки дефис ставить не нужно.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Элементы через дефис.',
        sampleCases: [{ input: '4 10 20 30 40', output: '10-20-30-40' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    for (int i = 0; i < n; i++) {\n        std::cout << a[i] << (i == n - 1 ? "" : "-");\n    }\n    std::cout << std::endl;\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n\nint main() {\n    int n;\n    std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    for (int i = 0; i < n; i++) {\n        std::cout << a[i] << (i == n - 1 ? "" : "-");\n    }\n    std::cout << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '4 10 20 30 40', expectedOutput: '10-20-30-40', isHidden: false },
          { input: '2 5 9', expectedOutput: '5-9', isHidden: false },
        ],
      },
      {
        id: 't-16-2',
        difficulty: 'EASY',
        title: 'Задача 16.2: Элементы с четными индексами',
        description: 'Дан массив из N чисел. Выведите через пробел только те элементы, которые стоят на четных индексах: `arr[0], arr[2], arr[4]...`',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Числа на четных позициях.',
        sampleCases: [{ input: '5 10 20 30 40 50', output: '10 30 50' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    for (int i = 0; i < n; i += 2) std::cout << a[i] << " ";\n    std::cout << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '5 10 20 30 40 50', expectedOutput: '10 30 50', isHidden: false },
          { input: '4 1 2 3 4', expectedOutput: '1 3', isHidden: false },
        ],
      },
      {
        id: 't-16-3',
        difficulty: 'EASY',
        title: 'Задача 16.3: Разворот массива в обратном порядке',
        description: 'Считайте N чисел и выведите их в обратном порядке (от последнего к первому) через пробел.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Элементы в обратном порядке.',
        sampleCases: [{ input: '3 5 8 2', output: '2 8 5' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    for (int i = n - 1; i >= 0; i--) std::cout << a[i] << " ";\n    std::cout << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '3 5 8 2', expectedOutput: '2 8 5', isHidden: false },
          { input: '4 1 2 3 4', expectedOutput: '4 3 2 1', isHidden: false },
        ],
      },
      {
        id: 't-16-4',
        difficulty: 'MEDIUM',
        title: 'Задача 16.4: Количество положительных элементов',
        description: 'Дан массив из N чисел. Посчитайте, сколько в нем строго положительных элементов (> 0).',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Количество положительных чисел.',
        sampleCases: [{ input: '5 1 -2 3 -4 5', output: '3' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int count = 0;\n    for (int i = 0; i < n; i++) {\n        int x; std::cin >> x;\n        if (x > 0) count++;\n    }\n    std::cout << count << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '5 1 -2 3 -4 5', expectedOutput: '3', isHidden: false },
          { input: '3 -1 -2 -3', expectedOutput: '0', isHidden: false },
        ],
      },
      {
        id: 't-16-5',
        difficulty: 'MEDIUM',
        title: 'Задача 16.5: Элементы, которые больше предыдущего',
        description: 'Дан массив из N чисел. Выведите через пробел все элементы, которые строго больше своего левого соседа (`arr[i] > arr[i - 1]`).',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Числа через пробел.',
        sampleCases: [{ input: '6 1 5 2 4 4 8', output: '5 4 8' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    for (int i = 1; i < n; i++) {\n        if (a[i] > a[i - 1]) std::cout << a[i] << " ";\n    }\n    std::cout << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '6 1 5 2 4 4 8', expectedOutput: '5 4 8', isHidden: false },
          { input: '3 1 2 3', expectedOutput: '2 3', isHidden: false },
        ],
      },
      {
        id: 't-16-6',
        difficulty: 'MEDIUM',
        title: 'Задача 16.6: Замена четных элементов на ноль',
        description: 'Считайте массив из N чисел. Замените все четные элементы на 0 и выведите обновленный массив через пробел.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Массив через пробел.',
        sampleCases: [{ input: '4 1 2 3 4', output: '1 0 3 0' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) {\n        std::cin >> a[i];\n        if (a[i] % 2 == 0) a[i] = 0;\n        std::cout << a[i] << " ";\n    }\n    std::cout << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '4 1 2 3 4', expectedOutput: '1 0 3 0', isHidden: false },
          { input: '3 7 9 11', expectedOutput: '7 9 11', isHidden: false },
        ],
      },
      {
        id: 't-16-7',
        difficulty: 'HARD',
        title: 'Задача 16.7: Проверка массива на строгое возрастание',
        description: 'Определите, упорядочен ли массив по строгому возрастанию (`a[0] < a[1] < a[2]...`). Выведите `YES`, если массив строго возрастает, и `NO` иначе.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: '`YES` или `NO`.',
        sampleCases: [{ input: '4 1 3 5 9', output: 'YES' }, { input: '4 1 3 3 5', output: 'NO' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    bool ok = true;\n    for (int i = 1; i < n; i++) {\n        if (a[i] <= a[i - 1]) { ok = false; break; }\n    }\n    std::cout << (ok ? "YES" : "NO") << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '4 1 3 5 9', expectedOutput: 'YES', isHidden: false },
          { input: '4 1 3 3 5', expectedOutput: 'NO', isHidden: false },
        ],
      },
      {
        id: 't-16-8',
        difficulty: 'HARD',
        title: 'Задача 16.8: Циклический сдвиг массива вправо на 1 позицию',
        description: 'Сдвиньте все элементы массива циклически вправо: последний элемент встает на место нулевого, а остальные сдвигаются на 1 вправо.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Сдвинутый массив через пробел.',
        sampleCases: [{ input: '4 1 2 3 4', output: '4 1 2 3' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    int last = a[n - 1];\n    for (int i = n - 1; i > 0; i--) a[i] = a[i - 1];\n    a[0] = last;\n    for (int i = 0; i < n; i++) std::cout << a[i] << " ";\n    std::cout << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '4 1 2 3 4', expectedOutput: '4 1 2 3', isHidden: false },
          { input: '3 10 20 30', expectedOutput: '30 10 20', isHidden: false },
        ],
      },
    ],
    quiz: [
      {
        question: 'С какого индекса начинается нумерация элементов массива в C++?',
        options: ['С 0', 'С 1', 'С -1', 'С любого выбранного'],
        correctIndex: 0,
        explanation: 'Индексация во всех структурах языка C++ строго начинается с нуля.',
      },
      {
        question: 'Какой индекс имеет ПОСЛЕДНИЙ элемент массива из 10 элементов: int arr[10]?',
        options: ['9 (индексы идут от 0 до 9)', '10', '11', '8'],
        correctIndex: 0,
        explanation: 'Для размера N последний допустимый индекс равен N - 1 (10 - 1 = 9).',
      },
      {
        question: 'Что произойдет в C++ при обращении к arr[15], если массив объявлен как int arr[10]?',
        options: [
          'Неопределенное поведение (Undefined Behavior / Buffer Overflow): чтение или запись в чужую память',
          'Компилятор автоматически расширит массив',
          'Программа вернет число 0',
          'Сработает исключение ArrayIndexOutOfBoundsException',
        ],
        correctIndex: 0,
        explanation: 'В C++ нет автоматической проверки границ массива, программа повредит память или аварийно упадет.',
      },
      {
        question: 'Как расположены элементы массива в физической оперативной памяти?',
        options: [
          'В едином непрерывном блоке памяти строго друг за другом',
          'Разбросаны по случайным ячейкам',
          'В разных секторах жесткого диска',
          'В видеопамяти',
        ],
        correctIndex: 0,
        explanation: 'Массив гарантирует непрерывность памяти, что обеспечивает максимальную скорость доступа.',
      },
      {
        question: 'Сколько байт займет массив: int arr[10], если sizeof(int) == 4?',
        options: ['40 байт (10 * 4 = 40)', '10 байт', '4 байта', '14 байт'],
        correctIndex: 0,
        explanation: 'Размер массива равен произведению количества элементов на размер одного элемента.',
      },
      {
        question: 'Как обнулить все элементы массива при его создании?',
        options: ['int arr[100] = {0};', 'int arr[100] = null;', 'int arr[100] = zero;', 'arr.clear();'],
        correctIndex: 0,
        explanation: 'Инициализатор {0} заполняет первый элемент нулем, а все остальные элементы гарантированно зануляет компилятор.',
      },
      {
        question: 'Что вычисляет выражение: sizeof(arr) / sizeof(arr[0])?',
        options: [
          'Количество элементов в статическом массиве',
          'Сумму элементов массива',
          'Среднее значение',
          'Максимальный элемент',
        ],
        correctIndex: 0,
        explanation: 'Общий размер массива в байтах, деленный на размер одного элемента, дает точное число элементов.',
      },
      {
        question: 'Почему при передаче массива в функцию принято передавать и его размер: void f(int arr[], int size)?',
        options: [
          'В C++ массив при передаче превращается в указатель и теряет информацию о своей длине (Decay)',
          'Функция не умеет считать',
          'Это требование языка ассемблера',
          'Для изменения размера массива',
        ],
        correctIndex: 0,
        explanation: 'Механизм array-to-pointer decay стирает размер массива, поэтому параметр size обязателен.',
      },
      {
        question: 'Какое условие в цикле for является безопасным для обхода массива длины N?',
        options: ['i < N', 'i <= N', 'i != N + 1', 'i < N - 1'],
        correctIndex: 0,
        explanation: 'Строгое условие i < N останавливает цикл на индексе N-1, предотвращая выход за границы.',
      },
      {
        question: 'Может ли массив в C++ хранить одновременно и числа int, и строки string?',
        options: [
          'Нет, классический массив C++ строго однороден (все элементы имеют один тип данных)',
          'Да, любые типы данных',
          'Только если размер меньше 5',
          'Только в Windows',
        ],
        correctIndex: 0,
        explanation: 'Массив является однородной структурой (homogeneous data structure).',
      },
    ],
    homework: [
      {
        title: 'ДЗ 16.1: Перестановка соседних элементов',
        difficulty: 'Базовый',
        description: 'В массиве из четного числа N элементов поменяйте местами каждые два соседних элемента: `a[0]` с `a[1]`, `a[2]` с `a[3]` и так далее.',
        inputFormat: 'Четное N, затем N чисел.',
        outputFormat: 'Массив после перестановки.',
        sample: '2 1 4 3',
      },
      {
        title: 'ДЗ 16.2: Сжатие массива без нулей',
        difficulty: 'Средний',
        description: 'Дан массив чисел. Выведите сначала все ненулевые элементы с сохранением их порядка, а затем нули в том количестве, в котором они встречались.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Сжатый массив.',
        sample: '1 3 5 0 0',
      },
      {
        title: 'ДЗ 16.3: Количество различных элементов в отсортированном массиве',
        difficulty: 'Повышенный',
        description: 'Дан массив, упорядоченный по неубыванию (`1 2 2 3 3 3 5`). Посчитайте, сколько в нем РАЗЛИЧНЫХ чисел.',
        inputFormat: 'Число N, затем отсортированный массив.',
        outputFormat: 'Количество уникальных чисел.',
        sample: '4',
      },
    ],
    summary: {
      takeaways: [
        'Массив хранит последовательность однотипных элементов в непрерывной памяти.',
        'Индексация начинается с 0 и заканчивается на N - 1.',
        'C++ не контролирует выход за границы массива (Buffer Overflow), это обязанность программиста.',
        'Массивы передаются в функции вместе с отдельным параметром их размера.',
      ],
      keyConstructs: [
        { construct: 'int a[N]', syntax: 'int arr[10] = {0};', description: 'Объявление массива фиксированного размера' },
        { construct: 'arr[i]', syntax: 'arr[0] = 5;', description: 'Доступ к элементу по индексу' },
        { construct: 'sizeof(a)/sizeof(a[0])', syntax: 'int len = sizeof(a)/sizeof(a[0]);', description: 'Количество элементов' },
      ],
      skillsChecklist: [
        'Умею создавать и заполнять массивы в цикле.',
        'Умею обходить массив в прямом и обратном порядке.',
        'Никогда не допускаю выхода за границы массива.',
      ],
    },
  },

  // --- УРОК 17 ---
  {
    lessonNum: 17,
    weekIndex: 5,
    title: 'Урок 17. Базовые алгоритмы обработки массивов',
    shortDesc: 'Сумма и среднее элементов, линейный поиск (Linear Search), фильтрация по предикату, подсчет частот.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Как устроены фундаментальные алгоритмы обхода и агрегации массивов.',
        'Вычисление суммы, произведения и точного среднего арифметического элементов.',
        'Алгоритм линейного поиска (Linear Search) и его сложность O(N).',
        'Фильтрация массива: отбор элементов, удовлетворяющих заданному критерию.',
        'Подсчет элементов с заданным свойством (четные, отрицательные, кратные K).',
      ],
      skills: [
        'Реализация линейного поиска элемента с флагом нахождения.',
        'Агрегация числовых характеристик массива.',
        'Построение новых отфильтрованных последовательностей.',
      ],
      competencies: [
        'Алгоритмическая база работы с коллекциями данных.',
        'Понимание линейного времени выполнения алгоритмов.',
      ],
    },
    theorySections: [
      {
        id: 'sec-17-aggregations',
        title: '1. Агрегация: сумма и среднее арифметическое',
        content: `**Агрегация** — это свертка массива из множества чисел в одно итоговое значение.

Для расчета суммы накапливаем значения всех ячеек в цикле:
\`\`\`cpp
long long sum = 0;
for (int i = 0; i < n; i++) {
    sum += arr[i];
}
double average = (double)sum / n; // Точное деление!
\`\`\`
⚠️ Чтобы среднее не обрезалось до целого, сумму обязательно приводят к типу \`double\`.`,
      },
      {
        id: 'sec-17-linear-search',
        title: '2. Алгоритм линейного поиска (Linear Search)',
        content: `Как узнать, есть ли число \`X\` в неотсортированном массиве?
Единственный способ — последовательно сравнить \`X\` с каждым элементом массива от первого до последнего:
\`\`\`cpp
int foundIndex = -1; // -1 означает «не найдено»
for (int i = 0; i < n; i++) {
    if (arr[i] == target) {
        foundIndex = i;
        break; // Нашли! Дальше искать не нужно
    }
}
\`\`\`
Сложность алгоритма: **\`O(N)\`** (в худшем случае проверяются все N элементов).`,
      },
      {
        id: 'sec-17-filtering',
        title: '3. Фильтрация элементов массива',
        content: `Фильтрация — это отбор только тех элементов, которые удовлетворяют условию (предикату).
Например, переписать все положительные числа в новый массив:
\`\`\`cpp
int positiveCount = 0;
for (int i = 0; i < n; i++) {
    if (arr[i] > 0) {
        filtered[positiveCount] = arr[i];
        positiveCount++;
    }
}
\`\`\``,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Целочисленное деление при расчете среднего арифметического',
        badCode: `int sum = 15, n = 4;\ndouble avg = sum / n; // Получит 3.0 вместо 3.75!`,
        goodCode: `double avg = (double)sum / n; // Получит 3.75`,
        explanation: 'Без явного приведения типа происходит целочисленное деление int на int.',
      },
      {
        title: 'Вывод сообщения «Не найдено» внутри цикла поиска',
        badCode: `for (int i=0; i<n; i++) {\n    if (a[i] == x) std::cout << "Найдено";\n    else std::cout << "Не найдено"; // ОШИБКА: напечатает 100 раз!\n}`,
        goodCode: `bool found = false;\nfor (int i=0; i<n; i++) if (a[i]==x) { found = true; break; }\nif (found) std::cout << "Найдено"; else std::cout << "Не найдено";`,
        explanation: 'Вывод вердикта о ненахождении элемента возможен только ПОСЛЕ завершения полного обхода массива.',
      },
    ],
    teacherTips: [
      'Всегда инициализируйте индекс найденного элемента значением -1 — это стандартный индикатор отсутствия в программировании.',
      'Не забывайте ставить break при нахождении первого вхождения, если повторные поиски не требуются.',
    ],
    examples: [
      {
        id: 'ex-17-1',
        title: 'Пример 1. Вычисление суммы и среднего арифметического оценок',
        description: 'Расчет успеваемости группы студентов.',
        code: `#include <iostream>

int main() {
    int grades[5] = {5, 4, 3, 5, 5};
    int sum = 0;

    for (int i = 0; i < 5; i++) {
        sum += grades[i];
    }

    double avg = double(sum) / 5;

    std::cout << "Сумма баллов: " << sum << std::endl;
    std::cout << "Средний балл: " << avg << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'double(sum) / 5', explanation: 'Явное приведение int к double перед операцией деления.' },
        ],
        output: `Сумма баллов: 20\nСредний балл: 4`,
        whyItWorks: 'Точный математический расчет среднего значения.',
      },
      {
        id: 'ex-17-2',
        title: 'Пример 2. Линейный поиск индекса элемента',
        description: 'Определение позиции числа в массиве или вывод -1.',
        code: `#include <iostream>

int main() {
    int arr[6] = {14, 25, 77, 34, 89, 12};
    int target = 34;

    int index = -1;
    for (int i = 0; i < 6; i++) {
        if (arr[i] == target) {
            index = i;
            break;
        }
    }

    if (index != -1) {
        std::cout << "Число " << target << " найдено на индексе: " << index << std::endl;
    } else {
        std::cout << "Число не найдено" << std::endl;
    }

    return 0;
}`,
        explanationLines: [
          { line: 'int index = -1;', explanation: 'Маркерное значение "не найдено".' },
          { line: 'break;', explanation: 'Остановка поиска после первого успешного совпадения.' },
        ],
        output: 'Число 34 найдено на индексе: 3',
        whyItWorks: 'Элемент 34 стоит на 3-м индексе (4-й по счету).',
      },
      {
        id: 'ex-17-3',
        title: 'Пример 3. Подсчет количества элементов по условию',
        description: 'Подсчет количества учеников со штрафными баллами (< 60).',
        code: `#include <iostream>

int main() {
    int scores[6] = {85, 42, 90, 58, 77, 30};
    int failedCount = 0;

    for (int i = 0; i < 6; i++) {
        if (scores[i] < 60) {
            failedCount++;
        }
    }

    std::cout << "Студентов с задолженностью: " << failedCount << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'if (scores[i] < 60) failedCount++;', explanation: 'Инкремент счетчика только при выполнении предиката.' },
        ],
        output: 'Студентов с задолженностью: 3',
        whyItWorks: 'Баллы 42, 58 и 30 меньше 60 — ровно 3 студента.',
      },
      {
        id: 'ex-17-4',
        title: 'Пример 4. Фильтрация: копирование четных чисел в отдельный массив',
        description: 'Разделение исходного массива на подмножество.',
        code: `#include <iostream>

int main() {
    int source[6] = {1, 2, 3, 4, 5, 6};
    int evens[6];
    int evenSize = 0;

    for (int i = 0; i < 6; i++) {
        if (source[i] % 2 == 0) {
            evens[evenSize] = source[i];
            evenSize++;
        }
    }

    std::cout << "Четные числа: ";
    for (int i = 0; i < evenSize; i++) {
        std::cout << evens[i] << " ";
    }
    std::cout << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'evens[evenSize] = source[i]; evenSize++;', explanation: 'Запись в новую ячейку и сдвиг указателя длины.' },
        ],
        output: 'Четные числа: 2 4 6',
        whyItWorks: 'Новый массив содержит только элементы, прошедшие проверку на четность.',
      },
      {
        id: 'ex-17-5',
        title: 'Пример 5. Проверка наличия дубликатов в массиве',
        description: 'Вложенный цикл для поиска совпадающих пар элементов.',
        code: `#include <iostream>

int main() {
    int a[5] = {10, 20, 30, 20, 50};
    bool hasDuplicates = false;

    for (int i = 0; i < 5; i++) {
        for (int j = i + 1; j < 5; j++) {
            if (a[i] == a[j]) {
                hasDuplicates = true;
                break;
            }
        }
        if (hasDuplicates) break;
    }

    std::cout << "Есть дубликаты: " << (hasDuplicates ? "ДА" : "НЕТ") << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'int j = i + 1;', explanation: 'Сравнение каждого элемента только со всеми последующими, чтобы не сравнивать элемент сам с собой.' },
        ],
        output: 'Есть дубликаты: ДА',
        whyItWorks: 'Число 20 встречается дважды на индексах 1 и 3.',
      },
    ],
    practiceTasks: [
      {
        id: 't-17-1',
        difficulty: 'EASY',
        title: 'Задача 17.1: Сумма всех элементов массива',
        description: 'Считайте число N и массив из N целых чисел. Выведите сумму всех его элементов.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Сумма элементов.',
        sampleCases: [{ input: '4 1 2 3 4', output: '10' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    long long sum = 0;\n    for (int i = 0; i < n; i++) {\n        int x; std::cin >> x;\n        sum += x;\n    }\n    std::cout << sum << std::endl;\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    long long sum = 0;\n    for (int i = 0; i < n; i++) {\n        int x; std::cin >> x;\n        sum += x;\n    }\n    std::cout << sum << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '4 1 2 3 4', expectedOutput: '10', isHidden: false },
          { input: '3 -5 10 -2', expectedOutput: '3', isHidden: false },
        ],
      },
      {
        id: 't-17-2',
        difficulty: 'EASY',
        title: 'Задача 17.2: Количество элементов, равных X',
        description: 'Дан массив из N чисел и контрольное число X. Посчитайте, сколько раз число X встречается в массиве.',
        inputFormat: 'Число N, затем N чисел, затем число X.',
        outputFormat: 'Количество вхождений X.',
        sampleCases: [{ input: '5 1 2 3 2 2 2', output: '3' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    int x; std::cin >> x;\n    int count = 0;\n    for (int i = 0; i < n; i++) {\n        if (a[i] == x) count++;\n    }\n    std::cout << count << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '5 1 2 3 2 2 2', expectedOutput: '3', isHidden: false },
          { input: '4 10 20 30 40 50', expectedOutput: '0', isHidden: false },
        ],
      },
      {
        id: 't-17-3',
        difficulty: 'EASY',
        title: 'Задача 17.3: Линейный поиск индекса первого вхождения',
        description: 'Найдите индекс первого вхождения числа X в массив из N чисел. Если число не найдено, выведите `-1`.',
        inputFormat: 'Число N, затем N чисел, затем число X.',
        outputFormat: 'Индекс элемента или -1.',
        sampleCases: [{ input: '4 10 20 30 40 30', output: '2' }, { input: '3 1 2 3 9', output: '-1' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    int x; std::cin >> x;\n    int idx = -1;\n    for (int i = 0; i < n; i++) {\n        if (a[i] == x) { idx = i; break; }\n    }\n    std::cout << idx << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '4 10 20 30 40 30', expectedOutput: '2', isHidden: false },
          { input: '3 1 2 3 9', expectedOutput: '-1', isHidden: false },
        ],
      },
      {
        id: 't-17-4',
        difficulty: 'MEDIUM',
        title: 'Задача 17.4: Среднее арифметическое элементов массива',
        description: 'Вычислите точное среднее арифметическое элементов массива. Если массив `1 2 3 4`, среднее `2.5`.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Вещественное число.',
        sampleCases: [{ input: '4 1 2 3 4', output: '2.5' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    double sum = 0;\n    for (int i = 0; i < n; i++) {\n        int x; std::cin >> x;\n        sum += x;\n    }\n    std::cout << sum / n << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '4 1 2 3 4', expectedOutput: '2.5', isHidden: false },
          { input: '3 10 20 30', expectedOutput: '20', isHidden: false },
        ],
      },
      {
        id: 't-17-5',
        difficulty: 'MEDIUM',
        title: 'Задача 17.5: Количество элементов, строго больших среднего арифметического',
        description: 'Найдите среднее арифметическое массива, а затем посчитайте, сколько элементов массива строго больше этого среднего значения.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Количество элементов > среднего.',
        sampleCases: [{ input: '4 1 2 3 4', output: '2' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    double sum = 0;\n    for (int i = 0; i < n; i++) {\n        std::cin >> a[i];\n        sum += a[i];\n    }\n    double avg = sum / n;\n    int count = 0;\n    for (int i = 0; i < n; i++) {\n        if (a[i] > avg) count++;\n    }\n    std::cout << count << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '4 1 2 3 4', expectedOutput: '2', isHidden: false },
          { input: '3 5 5 5', expectedOutput: '0', isHidden: false },
        ],
      },
      {
        id: 't-17-6',
        difficulty: 'MEDIUM',
        title: 'Задача 17.6: Произведение всех ненулевых элементов',
        description: 'Дан массив чисел. Вычислите произведение всех элементов, отличных от нуля. Если ненулевых элементов нет, выведите 0.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Произведение ненулевых чисел.',
        sampleCases: [{ input: '5 2 0 3 0 4', output: '24' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    long long prod = 1;\n    bool hasNonZero = false;\n    for (int i = 0; i < n; i++) {\n        int x; std::cin >> x;\n        if (x != 0) { prod *= x; hasNonZero = true; }\n    }\n    if (hasNonZero) std::cout << prod << std::endl;\n    else std::cout << 0 << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '5 2 0 3 0 4', expectedOutput: '24', isHidden: false },
          { input: '2 0 0', expectedOutput: '0', isHidden: false },
        ],
      },
      {
        id: 't-17-7',
        difficulty: 'HARD',
        title: 'Задача 17.7: Проверка массива на палиндром (симметричность)',
        description: 'Массив называется палиндромом, если он одинаково читается слева направо и справа налево (`a[i] == a[n - 1 - i]`). Выведите `YES` или `NO`.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: '`YES` или `NO`.',
        sampleCases: [{ input: '5 1 2 3 2 1', output: 'YES' }, { input: '4 1 2 3 4', output: 'NO' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    bool ok = true;\n    for (int i = 0; i < n / 2; i++) {\n        if (a[i] != a[n - 1 - i]) { ok = false; break; }\n    }\n    std::cout << (ok ? "YES" : "NO") << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '5 1 2 3 2 1', expectedOutput: 'YES', isHidden: false },
          { input: '4 1 2 3 4', expectedOutput: 'NO', isHidden: false },
        ],
      },
      {
        id: 't-17-8',
        difficulty: 'HARD',
        title: 'Задача 17.8: Поиск наиболее часто встречающегося элемента',
        description: 'Дан массив чисел. Найдите элемент, который встречается чаще всего (мода ряда). Если таких несколько, выведите любой из них.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Самый частый элемент.',
        sampleCases: [{ input: '6 1 3 2 3 4 3', output: '3' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    int maxFreq = 0, bestElem = a[0];\n    for (int i = 0; i < n; i++) {\n        int freq = 0;\n        for (int j = 0; j < n; j++) {\n            if (a[j] == a[i]) freq++;\n        }\n        if (freq > maxFreq) { maxFreq = freq; bestElem = a[i]; }\n    }\n    std::cout << bestElem << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '6 1 3 2 3 4 3', expectedOutput: '3', isHidden: false },
          { input: '4 5 5 2 2', expectedOutput: '5', isHidden: false },
        ],
      },
    ],
    quiz: [
      {
        question: 'Какова асимптотическая временная сложность алгоритма линейного поиска в массиве из N элементов?',
        options: ['O(N) — линейное время', 'O(1) — константное', 'O(N^2) — квадратичное', 'O(log N) — логарифмическое'],
        correctIndex: 0,
        explanation: 'В худшем случае линейный поиск проверяет каждый из N элементов ровно один раз.',
      },
      {
        question: 'Какое значение принято возвращать при неудачном поиске индекса элемента?',
        options: ['-1 (так как допустимые индексы строго >= 0)', '0', '999', 'false'],
        correctIndex: 0,
        explanation: 'Индекс -1 является универсальным общепринятым маркером отсутствия элемента.',
      },
      {
        question: 'Почему при расчете среднего значения double avg = sum / n; нужно приводить sum к double?',
        options: [
          'Иначе произойдет целочисленное деление с отбрасыванием дробной части',
          'Иначе будет ошибка компиляции',
          'Чтобы округлить в большую сторону',
          'Для очистки памяти',
        ],
        correctIndex: 0,
        explanation: 'Деление двух целых чисел int/int дает int, дробная часть теряется до присваивания в double.',
      },
      {
        question: 'Как досрочно остановить линейный поиск, если искомый элемент уже найден?',
        options: ['Вызвать оператор break;', 'Вызвать continue;', 'Написать exit(0);', 'Стереть массив'],
        correctIndex: 0,
        explanation: 'break мгновенно прерывает цикл поиска при первом совпадении.',
      },
      {
        question: 'Что делает алгоритм фильтрации массива?',
        options: [
          'Отбирает элементы, удовлетворяющие заданному условию, формируя выборку',
          'Сортирует элементы по возрастанию',
          'Удаляет весь массив',
          'Переводит числа в строки',
        ],
        correctIndex: 0,
        explanation: 'Фильтрация оставляет в выборке только элементы, для которых предикат истинен.',
      },
      {
        question: 'Сколько сравнений сделает линейный поиск в худшем случае для массива из 1 000 000 элементов?',
        options: ['1 000 000 сравнений', '1 сравнение', '500 000 сравнений', 'Бесконечно'],
        correctIndex: 0,
        explanation: 'Худший случай — элемент находится в самом конце массива или отсутствует вовсе (N проверок).',
      },
      {
        question: 'Какое стартовое значение должно быть у переменной-счетчика подходящих элементов?',
        options: ['0', '1', '-1', 'Размер массива'],
        correctIndex: 0,
        explanation: 'До начала проверки найдено 0 подходящих элементов.',
      },
      {
        question: 'Как проверить, что массив симметричен (палиндром)?',
        options: [
          'Сравнить элементы a[i] и a[n - 1 - i] для всех i от 0 до n/2',
          'Сложить все числа',
          'Проверить a[0] == a[1]',
          'Умножить массив на 2',
        ],
        correctIndex: 0,
        explanation: 'Симметричные элементы находятся на равном удалении от начала и конца: i и n-1-i.',
      },
      {
        question: 'Можно ли применить линейный поиск к неотсортированному массиву?',
        options: [
          'Да, линейный поиск работает с любым порядком элементов',
          'Нет, массив обязан быть отсортирован',
          'Только если в нем нет отрицательных чисел',
          'Только для четных N',
        ],
        correctIndex: 0,
        explanation: 'Линейный поиск универсален и не требует предварительной сортировки.',
      },
      {
        question: 'Что произойдет, если искать элемент в пустом массиве размера 0?',
        options: [
          'Цикл for (int i=0; i<0; i++) не выполнится ни разу, вернется -1',
          'Ошибка деления на ноль',
          'Зависание программы',
          'Краш памяти',
        ],
        correctIndex: 0,
        explanation: 'Условие 0 < 0 ложно сразу, поиск корректно вернет маркер отсутствия.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 17.1: Количество пар соседних элементов с одинаковыми знаками',
        difficulty: 'Базовый',
        description: 'Дан массив чисел. Посчитайте, сколько в нем пар соседних элементов, имеющих одинаковый знак: `(a[i] > 0 && a[i+1] > 0) || (a[i] < 0 && a[i+1] < 0)`.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Количество таких пар.',
        sample: '2',
      },
      {
        title: 'ДЗ 17.2: Разность суммы четных и нечетных элементов',
        difficulty: 'Средний',
        description: 'Найдите сумму всех четных чисел массива и сумму всех нечетных чисел массива. Выведите их разность: `evenSum - oddSum`.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Разность сумм.',
        sample: '5',
      },
      {
        title: 'ДЗ 17.3: Второе по величине число (Second Maximum)',
        difficulty: 'Повышенный',
        description: 'Найдите второй по величине элемент массива (элемент, который строго меньше абсолютного максимума, но больше или равен всем остальным). Гарантируется наличие хотя бы двух различных чисел.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Второй максимум.',
        sample: '8',
      },
    ],
    summary: {
      takeaways: [
        'Агрегация вычисляет единую числовую характеристику (сумму, среднее, произведение) по всему массиву.',
        'Линейный поиск (Linear Search) проверяет элементы по очереди за время O(N).',
        'Индекс -1 используется как общепринятый флаг отсутствия найденного элемента.',
        'Для фильтрации создают новый массив и счетчик отобранных элементов.',
      ],
      keyConstructs: [
        { construct: 'Линейный поиск', syntax: 'for (int i=0; i<n; i++) if (a[i]==target) return i;', description: 'Поиск за O(N)' },
        { construct: 'Среднее', syntax: 'double avg = (double)sum / n;', description: 'Точный расчет среднего' },
      ],
      skillsChecklist: [
        'Умею реализовывать линейный поиск элементов.',
        'Умею суммировать и находить среднее значение массива.',
        'Умею фильтровать данные по условию.',
      ],
    },
  },

  // --- УРОК 18 ---
  {
    lessonNum: 18,
    weekIndex: 5,
    title: 'Урок 18. Поиск экстремумов, разворот массива и сортировка выбором',
    shortDesc: 'Поиск минимума и максимума (min/max), реверс массива на месте (in-place reverse), алгоритм сортировки выбором (Selection Sort).',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Классический алгоритм поиска максимального и минимального элемента массива.',
        'Почему нельзя инициализировать максимум нулем (проблема отрицательных массивов).',
        'Разворот массива на месте (In-Place Reverse) двумя указателями без выделения дополнительной памяти.',
        'Базовые алгоритмы сортировки: алгоритм сортировки выбором (Selection Sort, O(N²)).',
        'Понятие отсортированного массива и стабильности сортировки.',
      ],
      skills: [
        'Нахождение экстремумов и их индексов в массиве.',
        'Разворот массивов методом двух указателей (left, right).',
        'Сортировка чисел по возрастанию и убыванию.',
      ],
      competencies: [
        'Понимание пространственной сложности In-Place O(1).',
        'Фундаментальное представление о сортировках данных.',
      ],
    },
    theorySections: [
      {
        id: 'sec-18-min-max',
        title: '1. Алгоритм поиска максимума и минимума',
        content: `Как найти самое большое число в массиве?
1. Берем **самый первый элемент** \`arr[0]\` и объявляем его текущим рекордсменом: \`int maxVal = arr[0];\`.
2. Пробегаем остальные элементы от \`1\` до \`N-1\`.
3. Если встречаем число больше текущего рекордсмена — обновляем рекорд:
\`\`\`cpp
int maxVal = arr[0];
int maxIndex = 0;
for (int i = 1; i < n; i++) {
    if (arr[i] > maxVal) {
        maxVal = arr[i];
        maxIndex = i;
    }
}
\`\`\`
⚠️ **Фатальная ошибка новичка**: писать \`int maxVal = 0;\`. Если все числа в массиве отрицательные (например, \`-5, -10, -2\`), программа ошибочно вернет \`0\`, которого даже нет в массиве! Всегда инициализируйте \`arr[0]\`.`,
      },
      {
        id: 'sec-18-reverse-inplace',
        title: '2. Разворот массива на месте (In-Place Reverse)',
        content: `Развернуть массив можно без создания второго массива! Для этого используют технику **двух указателей (левый и правый)**:
1. Левый указатель \`left = 0\`, правый \`right = N - 1\`.
2. Меняем местами \`arr[left]\` и \`arr[right]\` с помощью \`std::swap\`.
3. Сдвигаем \`left++\` и \`right--\`.
4. Повторяем, пока \`left < right\`:
\`\`\`cpp
int left = 0, right = n - 1;
while (left < right) {
    std::swap(arr[left], arr[right]);
    left++;
    right--;
}
\`\`\`
Память: **\`O(1)\`** (дополнительная память не требуется!).`,
      },
      {
        id: 'sec-18-selection-sort',
        title: '3. Сортировка выбором (Selection Sort)',
        content: `**Сортировка выбором** — один из самых понятных и наглядных алгоритмов сортировки:
1. Ищем минимальный элемент во всем массиве и меняем его местами с нулевым элементом.
2. Ищем минимальный элемент в оставшейся части (от 1 до N-1) и меняем с первым.
3. Повторяем для всех позиций:
\`\`\`cpp
for (int i = 0; i < n - 1; i++) {
    int minIdx = i;
    for (int j = i + 1; j < n; j++) {
        if (arr[j] < arr[minIdx]) {
            minIdx = j;
        }
    }
    std::swap(arr[i], arr[minIdx]);
}
\`\`\`
Сложность: **\`O(N²)\`**.`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Инициализация максимума нулем вместо первого элемента',
        badCode: `int max = 0; // ОШИБКА для массива {-10, -20, -5} max останется 0!`,
        goodCode: `int max = arr[0]; // ПРАВИЛЬНО`,
        explanation: 'Экстремум обязан инициализироваться реальным значением из массива.',
      },
      {
        title: 'Разворот массива до самого конца (двойной разворот)',
        badCode: `for (int i = 0; i < n; i++) std::swap(a[i], a[n - 1 - i]); // ОШИБКА: массив вернется в исходное состояние!`,
        goodCode: `for (int i = 0; i < n / 2; i++) std::swap(a[i], a[n - 1 - i]); // ПРАВИЛЬНО: строго до середины n/2`,
        explanation: 'Если пройти массив до конца, элементы поменяются местами дважды и вернутся на исходные позиции.',
      },
    ],
    teacherTips: [
      'Для быстрого обмена значений используйте стандартную функцию std::swap(a, b) из библиотеки <iostream> или <utility>.',
      'Запоминайте не только само максимальное значение, но и его индекс — это требуется в большинстве прикладных задач.',
    ],
    examples: [
      {
        id: 'ex-18-1',
        title: 'Пример 1. Поиск минимального и максимального элемента',
        description: 'Нахождение экстремумов за один проход цикла.',
        code: `#include <iostream>

int main() {
    int arr[6] = {45, -12, 89, 0, 105, -3};

    int minVal = arr[0];
    int maxVal = arr[0];

    for (int i = 1; i < 6; i++) {
        if (arr[i] < minVal) minVal = arr[i];
        if (arr[i] > maxVal) maxVal = arr[i];
    }

    std::cout << "Минимум: " << minVal << std::endl;
    std::cout << "Максимум: " << maxVal << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'int minVal = arr[0];', explanation: 'Стартуем с первого элемента.' },
          { line: 'if (arr[i] < minVal)', explanation: 'Обновление текущего минимума.' },
        ],
        output: `Минимум: -12\nМаксимум: 105`,
        whyItWorks: 'За 5 сравнений находятся оба экстремума.',
      },
      {
        id: 'ex-18-2',
        title: 'Пример 2. Разворот массива на месте (In-Place)',
        description: 'Техника двух встречных указателей.',
        code: `#include <iostream>
#include <utility>

int main() {
    int a[5] = {1, 2, 3, 4, 5};

    int left = 0, right = 4;
    while (left < right) {
        std::swap(a[left], a[right]);
        left++;
        right--;
    }

    std::cout << "Развернутый массив: ";
    for (int i = 0; i < 5; i++) {
        std::cout << a[i] << " ";
    }
    std::cout << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'std::swap(a[left], a[right]);', explanation: 'Обмен значений симметричных элементов.' },
          { line: 'left++; right--;', explanation: 'Движение указателей навстречу друг другу.' },
        ],
        output: 'Развернутый массив: 5 4 3 2 1',
        whyItWorks: 'Массив развернут без выделения байта дополнительной памяти.',
      },
      {
        id: 'ex-18-3',
        title: 'Пример 3. Сортировка выбором (Selection Sort) по возрастанию',
        description: 'Пошаговый поиск минимума и перемещение в начало.',
        code: `#include <iostream>
#include <utility>

int main() {
    int a[5] = {64, 25, 12, 22, 11};

    for (int i = 0; i < 4; i++) {
        int minIdx = i;
        for (int j = i + 1; j < 5; j++) {
            if (a[j] < a[minIdx]) {
                minIdx = j;
            }
        }
        std::swap(a[i], a[minIdx]);
    }

    std::cout << "Отсортированный массив: ";
    for (int i = 0; i < 5; i++) {
        std::cout << a[i] << " ";
    }
    std::cout << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'if (a[j] < a[minIdx]) minIdx = j;', explanation: 'Поиск индекса наименьшего элемента в неотсортированной части.' },
          { line: 'std::swap(a[i], a[minIdx]);', explanation: 'Постановка наименьшего элемента на позицию i.' },
        ],
        output: 'Отсортированный массив: 11 12 22 25 64',
        whyItWorks: 'После каждого внешнего шага i-й элемент гарантированно занимает свое финальное место.',
      },
      {
        id: 'ex-18-4',
        title: 'Пример 4. Обмен максимального и минимального элемента местами',
        description: 'Поиск индексов и перестановка.',
        code: `#include <iostream>
#include <utility>

int main() {
    int a[5] = {10, 50, 30, 20, 40};

    int minIdx = 0, maxIdx = 0;
    for (int i = 1; i < 5; i++) {
        if (a[i] < a[minIdx]) minIdx = i;
        if (a[i] > a[maxIdx]) maxIdx = i;
    }

    std::swap(a[minIdx], a[maxIdx]);

    std::cout << "После обмена min и max: ";
    for (int i = 0; i < 5; i++) std::cout << a[i] << " ";
    std::cout << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'std::swap(a[minIdx], a[maxIdx]);', explanation: 'Перестановка элементов по найденным индексам.' },
        ],
        output: 'После обмена min и max: 50 10 30 20 40',
        whyItWorks: 'Элементы 10 (мин) и 50 (макс) поменялись местами.',
      },
      {
        id: 'ex-18-5',
        title: 'Пример 5. Сортировка по убыванию',
        description: 'Модификация знака сравнения на > для обратной сортировки.',
        code: `#include <iostream>
#include <utility>

int main() {
    int a[4] = {5, 1, 9, 3};

    for (int i = 0; i < 3; i++) {
        int maxIdx = i;
        for (int j = i + 1; j < 4; j++) {
            if (a[j] > a[maxIdx]) {
                maxIdx = j;
            }
        }
        std::swap(a[i], a[maxIdx]);
    }

    std::cout << "По убыванию: ";
    for (int i = 0; i < 4; i++) std::cout << a[i] << " ";
    std::cout << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'if (a[j] > a[maxIdx])', explanation: 'Поиск наибольшего элемента для перемещения в начало.' },
        ],
        output: 'По убыванию: 9 5 3 1',
        whyItWorks: 'Сортировка формирует невозрастающий ряд.',
      },
    ],
    practiceTasks: [
      {
        id: 't-18-1',
        difficulty: 'EASY',
        title: 'Задача 18.1: Максимальный элемент массива',
        description: 'Считайте число N и массив из N чисел. Найдите и выведите максимальное число.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Максимальный элемент.',
        sampleCases: [{ input: '5 10 50 20 80 30', output: '80' }, { input: '3 -5 -2 -9', output: '-2' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    int mx = a[0];\n    for (int i = 1; i < n; i++) if (a[i] > mx) mx = a[i];\n    std::cout << mx << std::endl;\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    int mx = a[0];\n    for (int i = 1; i < n; i++) if (a[i] > mx) mx = a[i];\n    std::cout << mx << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '5 10 50 20 80 30', expectedOutput: '80', isHidden: false },
          { input: '3 -5 -2 -9', expectedOutput: '-2', isHidden: false },
        ],
      },
      {
        id: 't-18-2',
        difficulty: 'EASY',
        title: 'Задача 18.2: Индекс минимального элемента',
        description: 'Найдите индекс минимального элемента массива (если минимальных несколько, выведите индекс первого из них).',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Индекс минимума (от 0 до N-1).',
        sampleCases: [{ input: '4 50 12 80 30', output: '1' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    int minIdx = 0;\n    for (int i = 1; i < n; i++) if (a[i] < a[minIdx]) minIdx = i;\n    std::cout << minIdx << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '4 50 12 80 30', expectedOutput: '1', isHidden: false },
          { input: '3 9 4 1', expectedOutput: '2', isHidden: false },
        ],
      },
      {
        id: 't-18-3',
        difficulty: 'EASY',
        title: 'Задача 18.3: Разница между максимумом и минимумом',
        description: 'Найдите разность между максимальным и минимальным элементом массива: `maxVal - minVal`.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Разность `max - min`.',
        sampleCases: [{ input: '4 10 50 20 80', output: '70' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    int mn = a[0], mx = a[0];\n    for (int i = 1; i < n; i++) {\n        if (a[i] < mn) mn = a[i];\n        if (a[i] > mx) mx = a[i];\n    }\n    std::cout << mx - mn << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '4 10 50 20 80', expectedOutput: '70', isHidden: false },
          { input: '3 5 5 5', expectedOutput: '0', isHidden: false },
        ],
      },
      {
        id: 't-18-4',
        difficulty: 'MEDIUM',
        title: 'Задача 18.4: Обмен первого и максимального элемента',
        description: 'Поменяйте местами первый элемент массива (`a[0]`) и максимальный элемент. Выведите обновленный массив через пробел.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Массив после перестановки.',
        sampleCases: [{ input: '4 10 40 20 30', output: '40 10 20 30' }],
        starterCode: `#include <iostream>\n#include <utility>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    int mxIdx = 0;\n    for (int i = 1; i < n; i++) if (a[i] > a[mxIdx]) mxIdx = i;\n    std::swap(a[0], a[mxIdx]);\n    for (int i = 0; i < n; i++) std::cout << a[i] << " ";\n    std::cout << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '4 10 40 20 30', expectedOutput: '40 10 20 30', isHidden: false },
          { input: '3 9 1 2', expectedOutput: '9 1 2', isHidden: false },
        ],
      },
      {
        id: 't-18-5',
        difficulty: 'MEDIUM',
        title: 'Задача 18.5: Сортировка выбором по возрастанию',
        description: 'Отсортируйте массив из N чисел по возрастанию с помощью алгоритма сортировки выбором. Выведите отсортированный массив через пробел.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Отсортированные числа через пробел.',
        sampleCases: [{ input: '5 40 10 50 20 30', output: '10 20 30 40 50' }],
        starterCode: `#include <iostream>\n#include <utility>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    for (int i = 0; i < n - 1; i++) {\n        int minIdx = i;\n        for (int j = i + 1; j < n; j++) if (a[j] < a[minIdx]) minIdx = j;\n        std::swap(a[i], a[minIdx]);\n    }\n    for (int i = 0; i < n; i++) std::cout << a[i] << " ";\n    std::cout << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '5 40 10 50 20 30', expectedOutput: '10 20 30 40 50', isHidden: false },
          { input: '3 3 2 1', expectedOutput: '1 2 3', isHidden: false },
        ],
      },
      {
        id: 't-18-6',
        difficulty: 'MEDIUM',
        title: 'Задача 18.6: Сортировка по убыванию',
        description: 'Отсортируйте массив чисел по убыванию (от большего к меньшему).',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Числа по убыванию через пробел.',
        sampleCases: [{ input: '4 1 5 2 8', output: '8 5 2 1' }],
        starterCode: `#include <iostream>\n#include <utility>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    for (int i = 0; i < n - 1; i++) {\n        int maxIdx = i;\n        for (int j = i + 1; j < n; j++) if (a[j] > a[maxIdx]) maxIdx = j;\n        std::swap(a[i], a[maxIdx]);\n    }\n    for (int i = 0; i < n; i++) std::cout << a[i] << " ";\n    std::cout << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '4 1 5 2 8', expectedOutput: '8 5 2 1', isHidden: false },
          { input: '3 10 20 30', expectedOutput: '30 20 10', isHidden: false },
        ],
      },
      {
        id: 't-18-7',
        difficulty: 'HARD',
        title: 'Задача 18.7: Количество элементов, равных максимальному',
        description: 'Найдите максимум массива и посчитайте, сколько раз он встречается в массиве.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Количество максимумов.',
        sampleCases: [{ input: '5 3 5 2 5 5', output: '3' }],
        starterCode: `#include <iostream>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    int mx = a[0], count = 0;\n    for (int i = 1; i < n; i++) if (a[i] > mx) mx = a[i];\n    for (int i = 0; i < n; i++) if (a[i] == mx) count++;\n    std::cout << count << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '5 3 5 2 5 5', expectedOutput: '3', isHidden: false },
          { input: '4 1 2 3 4', expectedOutput: '1', isHidden: false },
        ],
      },
      {
        id: 't-18-8',
        difficulty: 'HARD',
        title: 'Задача 18.8: Медиана нечетного массива',
        description: 'Считайте нечетное число N (N = 2k + 1) и массив. Отсортируйте массив по возрастанию и выведите элемент, стоящий ровно посередине (медиану, `a[N / 2]`).',
        inputFormat: 'Нечетное число N, затем N чисел.',
        outputFormat: 'Медиана.',
        sampleCases: [{ input: '5 10 50 20 40 30', output: '30' }],
        starterCode: `#include <iostream>\n#include <utility>\n\nint main() {\n    int n; std::cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) std::cin >> a[i];\n    for (int i = 0; i < n - 1; i++) {\n        int minIdx = i;\n        for (int j = i + 1; j < n; j++) if (a[j] < a[minIdx]) minIdx = j;\n        std::swap(a[i], a[minIdx]);\n    }\n    std::cout << a[n / 2] << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '5 10 50 20 40 30', expectedOutput: '30', isHidden: false },
          { input: '3 9 1 5', expectedOutput: '5', isHidden: false },
        ],
      },
    ],
    quiz: [
      {
        question: 'Почему переменную maxVal нельзя инициализировать числом 0 при поиске максимума?',
        options: [
          'Если все числа в массиве отрицательные, 0 окажется ложным максимумом',
          'Компилятор выдаст ошибку инициализации',
          'Число 0 запрещено в C++',
          'Разницы нет, можно писать 0',
        ],
        correctIndex: 0,
        explanation: 'Экстремум всегда инициализируют первым элементом arr[0], чтобы учесть любые диапазоны чисел.',
      },
      {
        question: 'Что означает термин In-Place алгоритм?',
        options: [
          'Алгоритм модифицирует данные на месте без выделения дополнительной памяти O(1)',
          'Алгоритм работает только на месте установки компилятора',
          'Алгоритм не использует циклы',
          'Сортировка за 0 секунд',
        ],
        correctIndex: 0,
        explanation: 'In-Place алгоритмы экономят оперативную память, переставляя элементы внутри существующего массива.',
      },
      {
        question: 'До какого индекса i нужно делать swap(a[i], a[n-1-i]) для разворота массива?',
        options: ['Строго до половины: i < n / 2', 'До конца: i < n', 'i <= n', 'i == n / 2'],
        correctIndex: 0,
        explanation: 'Если разворачивать дальше n/2, элементы снова поменяются местами и вернутся в исходный порядок.',
      },
      {
        question: 'Каков принцип работы сортировки выбором (Selection Sort)?',
        options: [
          'На каждом шаге ищется минимум в неотсортированной части и ставится в начало',
          'Сравниваются соседние элементы и всплывают наверх',
          'Массив делится пополам',
          'Числа перемешиваются случайно',
        ],
        correctIndex: 0,
        explanation: 'Selection Sort последовательно выбирает наименьший оставшийся элемент.',
      },
      {
        question: 'Какова асимптотическая сложность сортировки выбором для N элементов?',
        options: ['O(N^2) — квадратичная', 'O(N) — линейная', 'O(log N)', 'O(N^3)'],
        correctIndex: 0,
        explanation: 'Сортировка выбором делает примерно N*(N-1)/2 сравнений, что дает сложность O(N²).',
      },
      {
        question: 'Что делает стандартная функция std::swap(x, y)?',
        options: [
          'Меняет местами значения двух переменных x и y',
          'Удаляет x и y',
          'Сравнивает x и y',
          'Возвращает максимальное из них',
        ],
        correctIndex: 0,
        explanation: 'std::swap выполняет эффективный обмен значений двух переменных через ссылки.',
      },
      {
        question: 'Сколько сравнений потребуется для поиска максимума в массиве из 10 элементов?',
        options: ['9 сравнений (первый элемент сравнивается с остальными 9)', '10 сравнений', '100 сравнений', '1 сравнение'],
        correctIndex: 0,
        explanation: 'Мы начинаем с arr[0] и сравниваем его с остальными N - 1 элементами.',
      },
      {
        question: 'Что такое медиана отсортированного массива нечетной длины?',
        options: [
          'Элемент, стоящий ровно посередине массива (a[n / 2])',
          'Среднее арифметическое первого и последнего',
          'Самое частое число',
          'Разность максимума и минимума',
        ],
        correctIndex: 0,
        explanation: 'Медиана делит отсортированный набор на две равные половины.',
      },
      {
        question: 'Как изменить сортировку выбором, чтобы она сортировала по убыванию?',
        options: [
          'Искать на каждом шаге максимум вместо минимума (поменять знак < на >)',
          'Запустить внешний цикл в обратную сторону',
          'Умножить все числа на -1 перед выводом',
          'Это невозможно в Selection Sort',
        ],
        correctIndex: 0,
        explanation: 'Замена поиска минимума на поиск максимума ставит наибольшие числа в начало.',
      },
      {
        question: 'Сколько перестановок (swap) делает сортировка выбором в худшем случае для массива из N элементов?',
        options: ['Не более N - 1 перестановок', 'N^2 перестановок', '2 * N перестановок', '0 перестановок'],
        correctIndex: 0,
        explanation: 'В отличие от пузырьковой сортировки, сортировка выбором делает не более одного swap на каждый шаг внешнего цикла.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 18.1: Удаление максимального элемента сдвигом влево',
        difficulty: 'Базовый',
        description: 'Найдите первое вхождение максимального элемента в массиве и удалите его, сдвинув все последующие элементы на одну позицию влево. Длина массива уменьшится на 1.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Массив из N - 1 чисел.',
        sample: '10 20 30',
      },
      {
        title: 'ДЗ 18.2: Пузырьковая сортировка (Bubble Sort)',
        difficulty: 'Средний',
        description: 'Реализуйте алгоритм пузырьковой сортировки: во внутреннем цикле сравниваются соседние элементы `a[j]` и `a[j+1]`, и если `a[j] > a[j+1]`, они меняются местами.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Отсортированный массив.',
        sample: '1 2 3 4',
      },
      {
        title: 'ДЗ 18.3: K-й по величине элемент',
        difficulty: 'Повышенный',
        description: 'Считайте число N, массив из N чисел и число K (1 <= K <= N). Отсортируйте массив по убыванию и выведите K-й элемент (например, 1-й по величине — это абсолютный максимум).',
        inputFormat: 'N, массив, K.',
        outputFormat: 'K-й максимум.',
        sample: '7',
      },
    ],
    summary: {
      takeaways: [
        'Экстремумы массива всегда инициализируются значением arr[0].',
        'Разворот массива на месте (In-Place) двумя встречными указателями требует O(1) памяти.',
        'Сортировка выбором (Selection Sort) работает за квадратичное время O(N²), но делает минимальное число перестановок (swap).',
        'std::swap — стандартная идиома обмена значений в C++.',
      ],
      keyConstructs: [
        { construct: 'Поиск min/max', syntax: 'int mx = a[0]; for(int i=1;i<n;i++) if(a[i]>mx) mx=a[i];', description: 'Поиск экстремума' },
        { construct: 'std::swap', syntax: 'std::swap(a[i], a[j]);', description: 'Обмен элементов' },
        { construct: 'Selection Sort', syntax: 'for(int i=0;i<n-1;i++) { ... swap(a[i], a[minIdx]); }', description: 'Сортировка выбором' },
      ],
      skillsChecklist: [
        'Умею находить максимальный и минимальный элемент и их индексы.',
        'Умею разворачивать массивы на месте без дополнительной памяти.',
        'Понимаю и умею реализовывать сортировку выбором.',
      ],
    },
  },
];

