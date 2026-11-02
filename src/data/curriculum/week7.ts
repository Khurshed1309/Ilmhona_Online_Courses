import { LessonData } from './types';

export const week7Lessons: LessonData[] = [
  // --- УРОК 19 ---
  {
    lessonNum: 19,
    weekIndex: 6,
    title: 'Урок 19. Продвинутая работа со строками std::string',
    shortDesc: 'Методы substr(), find(), rfind(), string::npos, replace(), insert(), erase(). Поиск подстрок.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Внутреннее устройство класса std::string в стандартной библиотеке C++.',
        'Выделение подстрок с помощью метода .substr(start, length).',
        'Поиск первого (.find) и последнего (.rfind) вхождения символа или подстроки.',
        'Константа std::string::npos и как правильно проверять, найдена ли подстрока.',
        'Модификация текста: вставка (.insert), удаление (.erase) и замена (.replace).',
      ],
      skills: [
        'Извлечение префиксов, суффиксов и фрагментов из текста.',
        'Поиск ключевых слов в строках.',
        'Редактирование строк на месте с помощью стандартных методов.',
      ],
      competencies: [
        'Текстовый парсинг и предобработка данных.',
        'Уверенное владение стандартными контейнерами C++.',
      ],
    },
    theorySections: [
      {
        id: 'sec-19-substr',
        title: '1. Метод .substr() — извлечение подстроки',
        content: `Метод **\`.substr(start_index, count)\`** возвращает новую строку, скопированную из исходной, начиная с индекса \`start_index\` длиной \`count\` символов:
\`\`\`cpp
std::string text = "Ilmhona Center";
std::string sub = text.substr(0, 7); // "Ilmhona" (7 символов с 0-го индекса)
\`\`\`
Если второй параметр не указан (\`text.substr(8)\`), метод скопирует весь остаток строки до самого конца!`,
      },
      {
        id: 'sec-19-find-npos',
        title: '2. Метод .find() и константа string::npos',
        content: `Метод **\`.find(sub)\`** ищет первое вхождение подстроки или символа и возвращает индекс первого совпадения.

Что вернет \`.find()\`, если подстрока **НЕ НАЙДЕНА**?
Он возвращает специальную константу **\`std::string::npos\`** (no position):
\`\`\`cpp
std::string s = "Hello, World!";
int pos = s.find("World"); // вернет 7

if (s.find("C++") == std::string::npos) {
    std::cout << "Слово не найдено!\\n";
}
\`\`\`
Константа \`npos\` равна максимальному значению типа \`size_t\` (-1 в беззнаковом представлении).`,
      },
      {
        id: 'sec-19-insert-erase',
        title: '3. Методы модификации: .insert(), .erase(), .replace()',
        content: `\`std::string\` позволяет легко редактировать содержимое:
- **\`.erase(pos, len)\`**: удаляет \`len\` символов, начиная с позиции \`pos\`.
- **\`.insert(pos, str)\`**: вставляет строку \`str\` в позицию \`pos\`.
- **\`.replace(pos, len, newStr)\`**: заменяет фрагмент длиной \`len\` на новую строку \`newStr\`.
- **\`.clear()\`**: полностью очищает строку (делает длину равной 0).
- **\`.empty()\`**: возвращает \`true\`, если строка пустая.`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Проверка результата find() на число -1 через int',
        badCode: `if (s.find("abc") == -1) // Опасно из-за несовпадения знаковости типов!`,
        goodCode: `if (s.find("abc") == std::string::npos) // ПРАВИЛЬНО`,
        explanation: 'find() возвращает беззнаковый тип size_t, поэтому канонический способ проверки — сравнение с std::string::npos.',
      },
      {
        title: 'Путаница между индексами и длиной в substr()',
        badCode: `std::string s = "abcdef";\ns.substr(2, 4); // Ожидали от 2 до 4 индекса, но второй параметр — ДЛИНА!`,
        goodCode: `s.substr(2, 4 - 2); // Если нужны индексы [2..4], длина равна 4 - 2 = 2`,
        explanation: 'Второй аргумент метода substr — это количество символов, а не конечный индекс.',
      },
    ],
    teacherTips: [
      'Для ввода строк с пробелами (например, ФИО) используйте std::getline(std::cin, str) вместо cin >> str.',
      'Используйте s.empty() вместо s.length() == 0 — это более идиоматично и быстро.',
    ],
    examples: [
      {
        id: 'ex-19-1',
        title: 'Пример 1. Извлечение имени и расширения файла через substr и find',
        description: 'Парсинг имени файла вида "document.pdf".',
        code: `#include <iostream>
#include <string>

int main() {
    std::string filename = "report_2026.pdf";

    int dotPos = filename.find('.');
    if (dotPos != std::string::npos) {
        std::string name = filename.substr(0, dotPos);
        std::string extension = filename.substr(dotPos + 1);

        std::cout << "Имя файла: " << name << std::endl;
        std::cout << "Расширение: " << extension << std::endl;
    }

    return 0;
}`,
        explanationLines: [
          { line: 'filename.find(\'.\')', explanation: 'Поиск позиции точки.' },
          { line: 'filename.substr(0, dotPos)', explanation: 'Срез от начала до точки.' },
          { line: 'filename.substr(dotPos + 1)', explanation: 'Срез от точки + 1 до конца строки.' },
        ],
        output: `Имя файла: report_2026\nРасширение: pdf`,
        whyItWorks: 'Комбинация find и substr позволяет точно делить строки по маркерам.',
      },
      {
        id: 'ex-19-2',
        title: 'Пример 2. Поиск подстроки и проверка на npos',
        description: 'Проверка наличия спам-слов в сообщении.',
        code: `#include <iostream>
#include <string>

int main() {
    std::string comment = "Отличный курс по C++ в Ilmhona!";
    std::string keyword = "Ilmhona";

    if (comment.find(keyword) != std::string::npos) {
        std::cout << "Ключевое слово '" << keyword << "' найдено на позиции: " 
                  << comment.find(keyword) << std::endl;
    } else {
        std::cout << "Слово не найдено" << std::endl;
    }

    return 0;
}`,
        explanationLines: [
          { line: '!= std::string::npos', explanation: 'Гарантирует, что подстрока присутствует в тексте.' },
        ],
        output: "Ключевое слово 'Ilmhona' найдено на позиции: 23",
        whyItWorks: 'Слово "Ilmhona" начинается с 23-го индекса строки.',
      },
      {
        id: 'ex-19-3',
        title: 'Пример 3. Замена подстроки через .replace()',
        description: 'Замена устаревшего года в тексте на 2026.',
        code: `#include <iostream>
#include <string>

int main() {
    std::string text = "Добро пожаловать в поток 2024 года!";
    int pos = text.find("2024");

    if (pos != std::string::npos) {
        text.replace(pos, 4, "2026");
    }

    std::cout << text << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'text.replace(pos, 4, "2026")', explanation: 'Заменяет 4 символа с позиции pos на строку "2026".' },
        ],
        output: 'Добро пожаловать в поток 2026 года!',
        whyItWorks: 'Метод replace заменяет целевой отрезок новыми символами.',
      },
      {
        id: 'ex-19-4',
        title: 'Пример 4. Удаление и вставка символов (.erase и .insert)',
        description: 'Форматирование строкового идентификатора.',
        code: `#include <iostream>
#include <string>

int main() {
    std::string code = "ID-999-TEMP";

    // Удаляем суффикс "-TEMP" (5 символов с конца)
    code.erase(code.length() - 5, 5);
    std::cout << "После erase: " << code << std::endl;

    // Вставляем префикс в начало
    code.insert(0, "ILMHONA-");
    std::cout << "После insert: " << code << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'code.erase(...)', explanation: 'Вырезает фрагмент из строки.' },
          { line: 'code.insert(0, ...)', explanation: 'Вставляет символы в нулевую позицию, сдвигая остальной текст.' },
        ],
        output: `После erase: ID-999\nПосле insert: ILMHONA-ID-999`,
        whyItWorks: 'Строка динамически меняет свою длину в оперативной памяти.',
      },
      {
        id: 'ex-19-5',
        title: 'Пример 5. Поиск последнего вхождения (.rfind)',
        description: 'Нахождение последнего пробела в предложении.',
        code: `#include <iostream>
#include <string>

int main() {
    std::string sentence = "Один два три четыре";

    int lastSpace = sentence.rfind(' ');
    std::string lastWord = sentence.substr(lastSpace + 1);

    std::cout << "Последнее слово: " << lastWord << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'sentence.rfind(\' \')', explanation: 'Поиск с правого конца строки (Reverse Find).' },
        ],
        output: 'Последнее слово: четыре',
        whyItWorks: 'rfind ищет символ справа налево, находя последнюю позицию.',
      },
    ],
    practiceTasks: [
      {
        id: 't-19-1',
        difficulty: 'EASY',
        title: 'Задача 19.1: Извлечение первых 3 символов',
        description: 'Дана строка длиной не менее 3 символов. Выведите подстроку из первых 3 символов с помощью `substr(0, 3)`.',
        inputFormat: 'Строка без пробелов.',
        outputFormat: 'Первые 3 символа.',
        sampleCases: [{ input: 'Programming', output: 'Pro' }, { input: 'Ilmhona', output: 'Ilm' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string s;\n    std::cin >> s;\n    std::cout << s.substr(0, 3) << std::endl;\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string s;\n    std::cin >> s;\n    std::cout << s.substr(0, 3) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'Programming', expectedOutput: 'Pro', isHidden: false },
          { input: 'Ilmhona', expectedOutput: 'Ilm', isHidden: false },
        ],
      },
      {
        id: 't-19-2',
        difficulty: 'EASY',
        title: 'Задача 19.2: Проверка наличия символа собачки @ в email',
        description: 'Считайте email-адрес. Если в нем есть символ `@`, выведите `VALID`, иначе `INVALID`.',
        inputFormat: 'Строка email.',
        outputFormat: '`VALID` или `INVALID`.',
        sampleCases: [{ input: 'student@ilmhona.com', output: 'VALID' }, { input: 'bademail.com', output: 'INVALID' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string email;\n    std::cin >> email;\n    if (email.find('@') != std::string::npos) std::cout << "VALID" << std::endl;\n    else std::cout << "INVALID" << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'student@ilmhona.com', expectedOutput: 'VALID', isHidden: false },
          { input: 'bademail.com', expectedOutput: 'INVALID', isHidden: false },
        ],
      },
      {
        id: 't-19-3',
        difficulty: 'EASY',
        title: 'Задача 19.3: Удаление первого и последнего символа',
        description: 'Дана строка длины >= 2. Выведите подстроку без первого и без последнего символа (`substr(1, s.length() - 2)`).',
        inputFormat: 'Строка.',
        outputFormat: 'Обрезанная строка.',
        sampleCases: [{ input: '[HELLO]', output: 'HELLO' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string s;\n    std::cin >> s;\n    std::cout << s.substr(1, s.length() - 2) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '[HELLO]', expectedOutput: 'HELLO', isHidden: false },
          { input: '"word"', expectedOutput: 'word', isHidden: false },
        ],
      },
      {
        id: 't-19-4',
        difficulty: 'MEDIUM',
        title: 'Задача 19.4: Извлечение домена сайта',
        description: 'Дан URL вида `http://site.com` или `https://ilmhona.org`. Извлеките всё, что идет после `://` (используйте find("://") + 3).',
        inputFormat: 'Строка URL.',
        outputFormat: 'Доменное имя.',
        sampleCases: [{ input: 'https://ilmhona.org', output: 'ilmhona.org' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string url;\n    std::cin >> url;\n    int p = url.find("://");\n    if (p != std::string::npos) std::cout << url.substr(p + 3) << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'https://ilmhona.org', expectedOutput: 'ilmhona.org', isHidden: false },
          { input: 'http://test.ru', expectedOutput: 'test.ru', isHidden: false },
        ],
      },
      {
        id: 't-19-5',
        difficulty: 'MEDIUM',
        title: 'Задача 19.5: Замена всех пробелов на подчеркивания',
        description: 'Считайте строку с пробелами через getline. Замените каждый символ пробела на подчеркивание `_` и выведите результат.',
        inputFormat: 'Строка текста с пробелами.',
        outputFormat: 'Строка со знаками подчеркивания.',
        sampleCases: [{ input: 'hello world test', output: 'hello_world_test' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string s;\n    std::getline(std::cin, s);\n    for (int i = 0; i < s.length(); i++) {\n        if (s[i] == ' ') s[i] = '_';\n    }\n    std::cout << s << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'hello world test', expectedOutput: 'hello_world_test', isHidden: false },
          { input: 'c plus plus', expectedOutput: 'c_plus_plus', isHidden: false },
        ],
      },
      {
        id: 't-19-6',
        difficulty: 'MEDIUM',
        title: 'Задача 19.6: Подсчет вхождений подстроки в строку',
        description: 'Дана строка `S` и короткая подстрока `sub`. Посчитайте, сколько раз `sub` встречается в `S` (используйте цикл с find(sub, pos)).',
        inputFormat: 'Две строки S и sub на отдельных строках.',
        outputFormat: 'Количество вхождений.',
        sampleCases: [{ input: 'banana\nna', output: '2' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string s, sub;\n    std::cin >> s >> sub;\n    int count = 0;\n    int pos = s.find(sub, 0);\n    while (pos != std::string::npos) {\n        count++;\n        pos = s.find(sub, pos + sub.length());\n    }\n    std::cout << count << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'banana\nna', expectedOutput: '2', isHidden: false },
          { input: 'aaaaa\naa', expectedOutput: '2', isHidden: false },
        ],
      },
      {
        id: 't-19-7',
        difficulty: 'HARD',
        title: 'Задача 19.7: Удаление тегов HTML вида <...>',
        description: 'Дана строка с HTML-тегом: `Hello, <b>World</b>!`. Удалите все фрагменты от `<` до `>` включительно. Выведите чистый текст.',
        inputFormat: 'Строка с тегами.',
        outputFormat: 'Очищенная строка.',
        sampleCases: [{ input: 'Hello, <b>World</b>!', output: 'Hello, World!' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string s;\n    std::getline(std::cin, s);\n    std::string res = "";\n    bool insideTag = false;\n    for (int i = 0; i < s.length(); i++) {\n        if (s[i] == '<') insideTag = true;\n        else if (s[i] == '>') insideTag = false;\n        else if (!insideTag) res += s[i];\n    }\n    std::cout << res << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'Hello, <b>World</b>!', expectedOutput: 'Hello, World!', isHidden: false },
          { input: '<i>C++</i>', expectedOutput: 'C++', isHidden: false },
        ],
      },
      {
        id: 't-19-8',
        difficulty: 'HARD',
        title: 'Задача 19.8: Калькулятор формулы вида A+B или A-B',
        description: 'Дана строка без пробелов, содержащая сложение или вычитание двух положительных чисел: например, `150+30` или `200-80`. Распарсите числа с помощью find и substr и выведите результат вычисления.',
        inputFormat: 'Строка с операцией.',
        outputFormat: 'Результат вычисления.',
        sampleCases: [{ input: '150+30', output: '180' }, { input: '200-80', output: '120' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string expr;\n    std::cin >> expr;\n    char op = '+';\n    int opPos = expr.find('+');\n    if (opPos == std::string::npos) {\n        opPos = expr.find('-');\n        op = '-';\n    }\n    int a = std::stoi(expr.substr(0, opPos));\n    int b = std::stoi(expr.substr(opPos + 1));\n    if (op == '+') std::cout << a + b << std::endl;\n    else std::cout << a - b << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '150+30', expectedOutput: '180', isHidden: false },
          { input: '200-80', expectedOutput: '120', isHidden: false },
        ],
      },
    ],
    quiz: [
      {
        question: 'Что означает второй параметр в вызове метода str.substr(pos, len)?',
        options: [
          'Количество символов (длину) извлекаемой подстроки',
          'Конечный индекс в строке',
          'Количество пробелов',
          'Номер копии',
        ],
        correctIndex: 0,
        explanation: 'substr принимает стартовый индекс и количество символов для копирования.',
      },
      {
        question: 'Что возвращает метод str.find("word"), если подстрока "word" отсутствует в str?',
        options: ['std::string::npos', '-1', '0', 'null'],
        correctIndex: 0,
        explanation: 'Стандарт C++ возвращает константу std::string::npos (no position).',
      },
      {
        question: 'Какой метод удаляет фрагмент из строки?',
        options: ['erase(pos, count)', 'delete(pos)', 'remove(pos)', 'drop(pos)'],
        correctIndex: 0,
        explanation: 'Метод .erase(pos, count) вырезает указанное число символов из строки.',
      },
      {
        question: 'Что делает вызов str.substr(5) без второго аргумента?',
        options: [
          'Возвращает подстроку от индекса 5 и до самого конца строки',
          'Возвращает ровно 5 символов',
          'Вызывает ошибку компиляции',
          'Удаляет первые 5 символов',
        ],
        correctIndex: 0,
        explanation: 'Если второй параметр опущен, substr копирует всю строку до конца.',
      },
      {
        question: 'В чем разница между find() и rfind()?',
        options: [
          'find ищет первое вхождение слева направо, а rfind — последнее вхождение (справа налево)',
          'rfind ищет случайный символ',
          'rfind удаляет подстроку',
          'Они ничем не отличаются',
        ],
        correctIndex: 0,
        explanation: 'rfind (Reverse Find) производит поиск с конца строки к началу.',
      },
      {
        question: 'Как проверить, что строка str пуста?',
        options: ['str.empty()', 'str.length() == null', 'str == 0', 'str.isZero()'],
        correctIndex: 0,
        explanation: 'Метод .empty() возвращает true, если длина строки равна 0.',
      },
      {
        question: 'Какая функция преобразует строку std::string в целое число int?',
        options: ['std::stoi(str)', 'int(str)', 'str.toInt()', 'str.parse()'],
        correctIndex: 0,
        explanation: 'std::stoi (String To Integer) парсит строку в целое число.',
      },
      {
        question: 'Что делает метод str.insert(0, "ABC")?',
        options: [
          'Вставляет строку "ABC" в самое начало строки str',
          'Заменяет первые 3 символа на ABC',
          'Удаляет ABC',
          'Добавляет ABC в конец',
        ],
        correctIndex: 0,
        explanation: 'insert с позицией 0 добавляет префикс перед существующим текстом.',
      },
      {
        question: 'Какова сложность поиска подстроки длины M в строке длины N методом .find() в среднем?',
        options: ['O(N * M) в худшем случае, O(N) в среднем', 'O(1)', 'O(log N)', 'O(N^3)'],
        correctIndex: 0,
        explanation: 'Базовый поиск подстроки производит посимвольное сканирование.',
      },
      {
        question: 'Как очистить строку str, сделав ее пустой?',
        options: ['str.clear();', 'str = null;', 'delete str;', 'str.reset();'],
        correctIndex: 0,
        explanation: 'Метод .clear() сбрасывает размер строки в 0.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 19.1: Поиск самого длинного слова',
        difficulty: 'Базовый',
        description: 'В строке из слов, разделенных пробелами, найдите и выведите самое длинное слово и его длину.',
        inputFormat: 'Строка слов.',
        outputFormat: 'Слово Длина.',
        sample: 'программирование 16',
      },
      {
        title: 'ДЗ 19.2: Парсинг CSV-строки',
        difficulty: 'Средний',
        description: 'Дана строка с разделителями-запятыми (CSV): `Иванов,20,Информатика`. Разбейте строку по запятым и выведите каждое поле на отдельной строке.',
        inputFormat: 'Строка через запятую.',
        outputFormat: '3 строки.',
        sample: 'Иванов\n20\nИнформатика',
      },
      {
        title: 'ДЗ 19.3: Замена всех вхождений подстроки на новую (Replace All)',
        difficulty: 'Повышенный',
        description: 'Реализуйте функцию `replaceAll(text, from, to)`, заменяющую абсолютно все вхождения подстроки `from` на `to` в тексте.',
        inputFormat: 'Текст, подстрока для поиска, подстрока для замены.',
        outputFormat: 'Итоговый текст.',
        sample: 'Результат замены.',
      },
    ],
    summary: {
      takeaways: [
        'Метод .substr(pos, len) возвращает срез строки длиной len символов с позиции pos.',
        'Метод .find() возвращает индекс первого совпадения либо константу std::string::npos.',
        'Для модификации строк служат методы .insert(), .erase(), .replace() и .clear().',
        'std::stoi преобразует строку цифр в числовой int.',
      ],
      keyConstructs: [
        { construct: '.substr()', syntax: 'std::string s = text.substr(0, 5);', description: 'Извлечение подстроки' },
        { construct: '.find()', syntax: 'if (s.find("abc") != std::string::npos)', description: 'Поиск подстроки' },
        { construct: 'std::stoi', syntax: 'int val = std::stoi("123");', description: 'Конвертация строки в число' },
      ],
      skillsChecklist: [
        'Умею извлекать подстроки и проверять наличие ключевых слов.',
        'Умею заменять и удалять фрагменты текста.',
        'Знаю, как безопасно работать с string::npos.',
      ],
    },
  },

  // --- УРОК 20 ---
  {
    lessonNum: 20,
    weekIndex: 6,
    title: 'Урок 20. Символьный анализ и библиотека <cctype>',
    shortDesc: 'Функции isdigit, isalpha, isalnum, isspace, toupper, tolower. Частотный анализ букв и символов.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Библиотека <cctype> для посимвольного анализа текстовой информации.',
        'Функции классификации символов: isdigit(), isalpha(), isalnum(), isspace(), ispunct().',
        'Функции изменения регистра: toupper() и tolower().',
        'Частотный анализ текста (подсчет количества каждой буквы через массив-счетчик).',
        'Валидация сложных паролей (наличие заглавных, строчных букв и цифр).',
      ],
      skills: [
        'Анализ и фильтрация символов в потоке текста.',
        'Приведение строк к верхнему или нижнему регистру (Case Insensitive).',
        'Построение гистограмм частот символов.',
      ],
      competencies: [
        'Понимание классификации символов в стандартах ASCII.',
        'Навыки реализации систем валидации пользовательских данных.',
      ],
    },
    theorySections: [
      {
        id: 'sec-20-cctype',
        title: '1. Библиотека <cctype> и функции классификации',
        content: `Библиотека **\`#include <cctype>\`** содержит быстрые встроенные функции для анализа символов:
- **\`isdigit(c)\`**: возвращает ненулевое значение, если \`c\` — десятичная цифра (\`'0'\`..\`'9'\`).
- **\`isalpha(c)\`**: истинно, если \`c\` — латинская буква (\`'a'\`..\`'z'\`, \`'A'\`..\`'Z'\`).
- **\`isalnum(c)\`**: истинно, если \`c\` — буква или цифра (alphanumeric).
- **\`isspace(c)\`**: истинно, если \`c\` — пробельный символ (пробел, табуляция, \`\\n\`).
- **\`ispunct(c)\`**: истинно, если \`c\` — знак препинания (\`,\`, \`.\`, \`!\`, \`?\`, \`-\`...).
- **\`isupper(c)\`** и **\`islower(c)\`**: проверка верхнего и нижнего регистра.`,
      },
      {
        id: 'sec-20-casing',
        title: '2. Изменение регистра: toupper и tolower',
        content: `Для преобразования регистра символа используются:
- **\`toupper(c)\`**: переводит строчную букву в заглавную (\`'a'\` -> \`'A'\`). Если символ уже заглавный или не буква — оставляет без изменений.
- **\`tolower(c)\`**: переводит заглавную букву в строчную (\`'G'\` -> \`'g'\`).

\`\`\`cpp
char ch = 'b';
char upper = std::toupper(ch); // 'B'
\`\`\`
Чтобы перевести **всю строку** в нижний регистр, достаточно обойти ее циклом:
\`\`\`cpp
for (int i = 0; i < s.length(); i++) {
    s[i] = std::tolower(s[i]);
}
\`\`\``,
      },
      {
        id: 'sec-20-freq-analysis',
        title: '3. Частотный анализ символов (Массив частот)',
        content: `Как быстро посчитать, сколько раз каждая буква алфавита встречается в тексте?
Создаем массив счетчиков на 26 элементов (по числу английских букв):
\`\`\`cpp
int freq[26] = {0};
for (char c : text) {
    if (isalpha(c)) {
        int index = tolower(c) - 'a'; // 'a'-'a'=0, 'b'-'a'=1...
        freq[index]++;
    }
}
\`\`\`
Сложность: **\`O(N)\`** за один проход текста!`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Сравнение результата isdigit с true',
        badCode: `if (isdigit(c) == true) // ОШИБКА: функции cctype возвращают ненулевой int, а не 1!`,
        goodCode: `if (isdigit(c)) // ПРАВИЛЬНО: неявно преобразуется в bool`,
        explanation: 'В C++ функции cctype исторически возвращают ненулевое целое число (например, 1, 2 или 4) при успехе, а не строгий bool 1.',
      },
      {
        title: 'Попытка вызвать toupper напрямую на объекте std::string',
        badCode: `std::string s = "ilmhona"; toupper(s); // ОШИБКА: toupper работает с char!`,
        goodCode: `for(char &c : s) c = toupper(c); // ПРАВИЛЬНО`,
        explanation: 'toupper принимает ровно один символ char, а не всю строку целиком.',
      },
    ],
    teacherTips: [
      'Используйте формулу c - \'0\' для быстрого перевода символа-цифры (\'5\') в числовое значение (5): int digit = ch - \'0\';',
      'Для сравнения строк без учета регистра переведите обе строки в нижний регистр tolower перед сравнением.',
    ],
    examples: [
      {
        id: 'ex-20-1',
        title: 'Пример 1. Классификация символов во введенной строке',
        description: 'Подсчет букв, цифр и знаков препинания.',
        code: `#include <iostream>
#include <string>
#include <cctype>

int main() {
    std::string text = "C++ 2026: Fast, Modern & Powerful!";

    int letters = 0, digits = 0, spaces = 0, puncts = 0;

    for (int i = 0; i < text.length(); i++) {
        char c = text[i];
        if (std::isalpha(c)) letters++;
        else if (std::isdigit(c)) digits++;
        else if (std::isspace(c)) spaces++;
        else if (std::ispunct(c)) puncts++;
    }

    std::cout << "Букв: " << letters << std::endl;
    std::cout << "Цифр: " << digits << std::endl;
    std::cout << "Пробелов: " << spaces << std::endl;
    std::cout << "Знаков: " << puncts << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: 'std::isalpha(c)', explanation: 'Проверка, является ли символ латинской буквой.' },
          { line: 'std::isdigit(c)', explanation: 'Проверка, является ли символ цифрой.' },
        ],
        output: `Букв: 22\nЦифр: 4\nПробелов: 5\nЗнаков: 4`,
        whyItWorks: 'Полная статистика состава текстовой строки.',
      },
      {
        id: 'ex-20-2',
        title: 'Пример 2. Перевод строки в верхний регистр (Uppercase)',
        description: 'Преобразование всех букв в заглавные.',
        code: `#include <iostream>
#include <string>
#include <cctype>

int main() {
    std::string brand = "ilmhona education";

    for (int i = 0; i < brand.length(); i++) {
        brand[i] = std::toupper(brand[i]);
    }

    std::cout << brand << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'brand[i] = std::toupper(...)', explanation: 'Посимвольное замещение буквы на заглавный вариант.' },
        ],
        output: 'ILMHONA EDUCATION',
        whyItWorks: 'Все строчные буквы преобразованы в заглавные.',
      },
      {
        id: 'ex-20-3',
        title: 'Пример 3. Проверка надежности пароля',
        description: 'Проверка пароля: длина >= 8, есть цифра, есть заглавная и строчная буквы.',
        code: `#include <iostream>
#include <string>
#include <cctype>

bool isStrongPassword(const std::string &pass) {
    if (pass.length() < 8) return false;

    bool hasUpper = false, hasLower = false, hasDigit = false;
    for (int i = 0; i < pass.length(); i++) {
        char c = pass[i];
        if (std::isupper(c)) hasUpper = true;
        if (std::islower(c)) hasLower = true;
        if (std::isdigit(c)) hasDigit = true;
    }

    return hasUpper && hasLower && hasDigit;
}

int main() {
    std::cout << std::boolalpha;
    std::cout << "Пароль 'admin': " << isStrongPassword("admin") << std::endl;
    std::cout << "Пароль 'Ilmhona2026': " << isStrongPassword("Ilmhona2026") << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'hasUpper && hasLower && hasDigit', explanation: 'Комплексный предикат безопасности.' },
        ],
        output: `Пароль 'admin': false\nПароль 'Ilmhona2026': true`,
        whyItWorks: 'Пароль Ilmhona2026 соответствует всем критериям стойкости.',
      },
      {
        id: 'ex-20-4',
        title: 'Пример 4. Быстрое преобразование символов-цифр в сумму чисел',
        description: 'Суммирование цифр, записанных в строке, формулой ch - \'0\'.',
        code: `#include <iostream>
#include <string>
#include <cctype>

int main() {
    std::string code = "A-5-B-3-C-8";
    int digitSum = 0;

    for (int i = 0; i < code.length(); i++) {
        if (std::isdigit(code[i])) {
            int val = code[i] - '0'; // Превращаем '5' в число 5
            digitSum += val;
        }
    }

    std::cout << "Сумма цифр в коде: " << digitSum << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'code[i] - \'0\'', explanation: 'Разница ASCII-кодов символа цифры и нуля дает точное числовое значение.' },
        ],
        output: 'Сумма цифр в коде: 16',
        whyItWorks: '5 + 3 + 8 = 16.',
      },
      {
        id: 'ex-20-5',
        title: 'Пример 5. Частотный анализ английских букв',
        description: 'Подсчет частоты появления каждой буквы в слове.',
        code: `#include <iostream>
#include <string>
#include <cctype>

int main() {
    std::string word = "success";
    int count[26] = {0};

    for (int i = 0; i < word.length(); i++) {
        char c = std::tolower(word[i]);
        if (c >= 'a' && c <= 'z') {
            count[c - 'a']++;
        }
    }

    std::cout << "Буква 's' встретилась: " << count['s' - 'a'] << " раз" << std::endl;
    std::cout << "Буква 'c' встретилась: " << count['c' - 'a'] << " раз" << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'count[c - \'a\']++', explanation: 'Индекс ячейки определяется смещением от символа \'a\'.' },
        ],
        output: `Буква 's' встретилась: 3 раз\nБуква 'c' встретилась: 2 раз`,
        whyItWorks: 'В слове "success" три буквы s и две буквы c.',
      },
    ],
    practiceTasks: [
      {
        id: 't-20-1',
        difficulty: 'EASY',
        title: 'Задача 20.1: Подсчет количества цифр в строке',
        description: 'Считайте строку. Посчитайте, сколько цифр (\'0\'..\'9\') в ней содержится с помощью `isdigit`.',
        inputFormat: 'Строка символов.',
        outputFormat: 'Количество цифр.',
        sampleCases: [{ input: 'user2026pass', output: '4' }],
        starterCode: `#include <iostream>\n#include <string>\n#include <cctype>\n\nint main() {\n    std::string s;\n    std::cin >> s;\n    int count = 0;\n    for (int i = 0; i < s.length(); i++) if (std::isdigit(s[i])) count++;\n    std::cout << count << std::endl;\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n#include <string>\n#include <cctype>\n\nint main() {\n    std::string s;\n    std::cin >> s;\n    int count = 0;\n    for (int i = 0; i < s.length(); i++) if (std::isdigit(s[i])) count++;\n    std::cout << count << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'user2026pass', expectedOutput: '4', isHidden: false },
          { input: 'nodigits', expectedOutput: '0', isHidden: false },
        ],
      },
      {
        id: 't-20-2',
        difficulty: 'EASY',
        title: 'Задача 20.2: Инверсия регистра одного символа',
        description: 'Считайте символ. Если он строчный — выведите его заглавным, если заглавный — строчным. Если не буква — выведите без изменений.',
        inputFormat: 'Один символ.',
        outputFormat: 'Преобразованный символ.',
        sampleCases: [{ input: 'a', output: 'A' }, { input: 'B', output: 'b' }],
        starterCode: `#include <iostream>\n#include <cctype>\n\nint main() {\n    char c;\n    std::cin >> c;\n    if (std::islower(c)) std::cout << char(std::toupper(c)) << std::endl;\n    else if (std::isupper(c)) std::cout << char(std::tolower(c)) << std::endl;\n    else std::cout << c << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'a', expectedOutput: 'A', isHidden: false },
          { input: 'B', expectedOutput: 'b', isHidden: false },
          { input: '7', expectedOutput: '7', isHidden: true },
        ],
      },
      {
        id: 't-20-3',
        difficulty: 'EASY',
        title: 'Задача 20.3: Перевод строки в нижний регистр (Lowercase)',
        description: 'Считайте строку латинских букв и переведите ее полностью в нижний регистр.',
        inputFormat: 'Строка.',
        outputFormat: 'Строка в нижнем регистре.',
        sampleCases: [{ input: 'ILMHONA', output: 'ilmhona' }],
        starterCode: `#include <iostream>\n#include <string>\n#include <cctype>\n\nint main() {\n    std::string s;\n    std::cin >> s;\n    for (int i = 0; i < s.length(); i++) s[i] = std::tolower(s[i]);\n    std::cout << s << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'ILMHONA', expectedOutput: 'ilmhona', isHidden: false },
          { input: 'HeLLo', expectedOutput: 'hello', isHidden: false },
        ],
      },
      {
        id: 't-20-4',
        difficulty: 'MEDIUM',
        title: 'Задача 20.4: Удаление всех небуквенных символов',
        description: 'Дана строка. Оставьте в ней только латинские буквы (`isalpha`), а все остальные символы (цифры, знаки препинания, пробелы) отфильтруйте.',
        inputFormat: 'Строка.',
        outputFormat: 'Строка только из букв.',
        sampleCases: [{ input: 'C++_2026_Course!', output: 'CCourse' }],
        starterCode: `#include <iostream>\n#include <string>\n#include <cctype>\n\nint main() {\n    std::string s, res = "";\n    std::cin >> s;\n    for (int i = 0; i < s.length(); i++) if (std::isalpha(s[i])) res += s[i];\n    std::cout << res << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'C++_2026_Course!', expectedOutput: 'CCourse', isHidden: false },
          { input: '123abc456', expectedOutput: 'abc', isHidden: false },
        ],
      },
      {
        id: 't-20-5',
        difficulty: 'MEDIUM',
        title: 'Задача 20.5: Сумма всех цифр, встреченных в тексте',
        description: 'Считайте строку, содержащую буквы и цифры. Найдите сумму числовых значений всех цифр (например, в строке `a2b5c1` сумма 2+5+1 = 8).',
        inputFormat: 'Строка.',
        outputFormat: 'Сумма цифр.',
        sampleCases: [{ input: 'a2b5c1', output: '8' }],
        starterCode: `#include <iostream>\n#include <string>\n#include <cctype>\n\nint main() {\n    std::string s;\n    std::cin >> s;\n    int sum = 0;\n    for (int i = 0; i < s.length(); i++) {\n        if (std::isdigit(s[i])) sum += (s[i] - '0');\n    }\n    std::cout << sum << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'a2b5c1', expectedOutput: '8', isHidden: false },
          { input: 'no9digits1', expectedOutput: '10', isHidden: false },
        ],
      },
      {
        id: 't-20-6',
        difficulty: 'MEDIUM',
        title: 'Задача 20.6: Проверка надежности пароля (True/False)',
        description: 'Пароль надежный, если его длина >= 8, в нем есть хотя бы одна цифра и хотя бы одна заглавная буква. Выведите `STRONG` или `WEAK`.',
        inputFormat: 'Строка пароля.',
        outputFormat: '`STRONG` или `WEAK`.',
        sampleCases: [{ input: 'Pass2026', output: 'STRONG' }, { input: 'password', output: 'WEAK' }],
        starterCode: `#include <iostream>\n#include <string>\n#include <cctype>\n\nint main() {\n    std::string s;\n    std::cin >> s;\n    bool hasD = false, hasU = false;\n    for (int i = 0; i < s.length(); i++) {\n        if (std::isdigit(s[i])) hasD = true;\n        if (std::isupper(s[i])) hasU = true;\n    }\n    if (s.length() >= 8 && hasD && hasU) std::cout << "STRONG" << std::endl;\n    else std::cout << "WEAK" << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'Pass2026', expectedOutput: 'STRONG', isHidden: false },
          { input: 'password', expectedOutput: 'WEAK', isHidden: false },
        ],
      },
      {
        id: 't-20-7',
        difficulty: 'HARD',
        title: 'Задача 20.7: Подсчет гласных и согласных латинских букв',
        description: 'Считайте строку. Посчитайте отдельно количество гласных букв (`A, E, I, O, U, Y` без учета регистра) и количество согласных. Выведите: `Гласных: X Согласных: Y`.',
        inputFormat: 'Строка латинских букв.',
        outputFormat: '`Гласных: X Согласных: Y`.',
        sampleCases: [{ input: 'Education', output: 'Гласных: 5 Согласных: 4' }],
        starterCode: `#include <iostream>\n#include <string>\n#include <cctype>\n\nint main() {\n    std::string s;\n    std::cin >> s;\n    int v = 0, c = 0;\n    for (int i = 0; i < s.length(); i++) {\n        if (std::isalpha(s[i])) {\n            char ch = std::tolower(s[i]);\n            if (ch=='a'||ch=='e'||ch=='i'||ch=='o'||ch=='u'||ch=='y') v++;\n            else c++;\n        }\n    }\n    std::cout << "Гласных: " << v << " Согласных: " << c << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'Education', expectedOutput: 'Гласных: 5 Согласных: 4', isHidden: false },
          { input: 'Sky', expectedOutput: 'Гласных: 1 Согласных: 2', isHidden: false },
        ],
      },
      {
        id: 't-20-8',
        difficulty: 'HARD',
        title: 'Задача 20.8: Самая частая буква в тексте',
        description: 'Найдите строчную латинскую букву, которая встречается чаще всего в тексте. Если частоты равны, выведите ту, что раньше в алфавите.',
        inputFormat: 'Строка латинских букв.',
        outputFormat: 'Самая частая буква.',
        sampleCases: [{ input: 'abracadabra', output: 'a' }],
        starterCode: `#include <iostream>\n#include <string>\n#include <cctype>\n\nint main() {\n    std::string s;\n    std::cin >> s;\n    int freq[26] = {0};\n    for (int i = 0; i < s.length(); i++) {\n        if (std::isalpha(s[i])) freq[std::tolower(s[i]) - 'a']++;\n    }\n    int mx = 0; char best = 'a';\n    for (int i = 0; i < 26; i++) {\n        if (freq[i] > mx) { mx = freq[i]; best = 'a' + i; }\n    }\n    std::cout << best << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'abracadabra', expectedOutput: 'a', isHidden: false },
          { input: 'success', expectedOutput: 's', isHidden: false },
        ],
      },
    ],
    quiz: [
      {
        question: 'Какая библиотека C++ содержит функции isdigit, isalpha, toupper?',
        options: ['<cctype>', '<string>', '<cmath>', '<algorithm>'],
        correctIndex: 0,
        explanation: '<cctype> (C Character Types) содержит стандартные функции анализа отдельных символов.',
      },
      {
        question: 'Что возвращает функция std::isdigit(\'7\')?',
        options: ['Ненулевое целое число (истина)', 'false', 'Символ \'7\'', 'Число 7'],
        correctIndex: 0,
        explanation: 'isdigit возвращает ненулевое значение, если аргумент является цифрой ASCII.',
      },
      {
        question: 'Как быстро преобразовать символ-цифру char ch = \'5\' в целое число int со значением 5?',
        options: ['ch - \'0\'', 'int(ch)', 'ch + 5', 'ch * 10'],
        correctIndex: 0,
        explanation: 'В ASCII цифры идут подряд: код \'5\' (53) минус код \'0\' (48) дает точное число 5.',
      },
      {
        question: 'Что вернет вызов std::toupper(\'!\') для небуквенного символа?',
        options: ['Сам символ \'!\' без изменений', 'Символ пробела', '0', 'Ошибку компиляции'],
        correctIndex: 0,
        explanation: 'toupper оставляет символы без изменений, если они не являются строчными буквами.',
      },
      {
        question: 'Что проверяет функция std::isalnum(c)?',
        options: [
          'Является ли символ буквой ИЛИ десятичной цифрой (alphanumeric)',
          'Является ли символ знаком препинания',
          'Является ли символ пробелом',
          'Проверяет четность кода',
        ],
        correctIndex: 0,
        explanation: 'isalnum расшифровывается как is alpha or numeric.',
      },
      {
        question: 'Сколько букв в английском алфавите используется для индексации c - \'a\'?',
        options: ['26 букв', '33 буквы', '32 буквы', '24 буквы'],
        correctIndex: 0,
        explanation: 'В латинском алфавите ровно 26 букв (от \'a\' до \'z\').',
      },
      {
        question: 'Что проверяет функция std::isspace(c)?',
        options: [
          'Является ли символ пробелом, знаком табуляции или переносом строки',
          'Только космические символы',
          'Только символ точки',
          'Только цифру 0',
        ],
        correctIndex: 0,
        explanation: 'isspace детектирует любые пробельные символы (пробел, \\t, \\n, \\r).',
      },
      {
        question: 'Какое значение вернет std::tolower(\'A\')?',
        options: ['Символ \'a\'', 'Код 65', 'false', 'Строку "a"'],
        correctIndex: 0,
        explanation: 'tolower переводит заглавную букву в соответствующую строчную.',
      },
      {
        question: 'Какая функция проверяет, является ли буква заглавной?',
        options: ['isupper(c)', 'iscapital(c)', 'isbig(c)', 'isAlphaUpper(c)'],
        correctIndex: 0,
        explanation: 'isupper проверяет верхний регистр символа.',
      },
      {
        question: 'Что делает выражение: c >= \'a\' && c <= \'z\'?',
        options: [
          'Проверяет, что символ c является строчной латинской буквой',
          'Сравнивает строки',
          'Сортирует алфавит',
          'Вызывает ошибку',
        ],
        correctIndex: 0,
        explanation: 'В таблице ASCII строчные латинские буквы расположены непрерывным блоком.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 20.1: Преобразование строки в заголовочный регистр (Title Case)',
        difficulty: 'Базовый',
        description: 'Преобразуйте предложение так, чтобы первое слово начиналось с заглавной буквы, а все остальные буквы стали строчными.',
        inputFormat: 'Строка.',
        outputFormat: 'Преобразованная строка.',
        sample: 'Итог преобразования.',
      },
      {
        title: 'ДЗ 20.2: Очистка телефонного номера от скобок и дефисов',
        difficulty: 'Средний',
        description: 'Дана строка вида `+7 (999) 123-45-67`. Извлеките из нее только цифры с помощью `isdigit` и выведите непрерывную строку цифр.',
        inputFormat: 'Номер со знаками.',
        outputFormat: 'Только цифры: `79991234567`.',
        sample: '79991234567',
      },
      {
        title: 'ДЗ 20.3: Анаграммы двух слов (Anagram Check)',
        difficulty: 'Повышенный',
        description: 'Два слова называются анаграммами, если одно получается перестановкой букв другого (например `listen` и `silent`). Посчитайте частоты букв обоих слов и проверьте их совпадение. Выведите `YES` или `NO`.',
        inputFormat: 'Два слова через пробел.',
        outputFormat: '`YES` или `NO`.',
        sample: 'YES',
      },
    ],
    summary: {
      takeaways: [
        'Библиотека <cctype> предоставляет быстрые функции классификации: isdigit, isalpha, isalnum, isspace.',
        'toupper и tolower безопасно меняют регистр символов.',
        'Формула ch - \'0\' переводит символ-цифру в числовое значение int.',
        'Массив частот размером 26 элементов позволяет проводить частотный анализ текста за один линейный проход O(N).',
      ],
      keyConstructs: [
        { construct: 'isdigit(c)', syntax: 'if (std::isdigit(c))', description: 'Проверка на цифру' },
        { construct: 'isalpha(c)', syntax: 'if (std::isalpha(c))', description: 'Проверка на букву' },
        { construct: 'toupper/tolower', syntax: 'c = std::toupper(c);', description: 'Преобразование регистра' },
        { construct: 'c - \'0\'', syntax: 'int d = ch - \'0\';', description: 'Символ в число' },
      ],
      skillsChecklist: [
        'Умею анализировать текст по типам символов.',
        'Умею преобразовывать регистр строк.',
        'Умею реализовывать частотный анализ символов.',
      ],
    },
  },

  // --- УРОК 21 ---
  {
    lessonNum: 21,
    weekIndex: 6,
    title: 'Урок 21. Алгоритмические задачи на строках: палиндромы и шифрование',
    shortDesc: 'Палиндромы без учета пробелов и регистра. Шифр Цезаря со сдвигом K. Разворот слов в предложении.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Паттерн двух указателей (Two Pointers) для строковых алгоритмов.',
        'Проверка строки на палиндром с фильтрацией пробелов и нечувствительностью к регистру.',
        'Криптографический шифр Цезаря: циклическая арифметика по модулю 26.',
        'Разбиение строки на слова (Tokenization) и переворот каждого слова.',
        'Строковые преобразования на месте без лишних аллокаций памяти.',
      ],
      skills: [
        'Реализация классических текстовых алгоритмов собеседований (LeetCode / Олимпиады).',
        'Шифрование и дешифрование сообщений по ключу.',
        'Обработка предложений со знаками препинания.',
      ],
      competencies: [
        'Уверенное объединение работы со строками, массивами и циклами.',
        'Готовность к разработке завершающего консольного проекта.',
      ],
    },
    theorySections: [
      {
        id: 'sec-21-palindrome-advanced',
        title: '1. Настоящий палиндром: игнорирование регистра и пробелов',
        content: `Фраза **«А роза упала на лапу Азора»** (или на латинице **«Madam, I'm Adam»**) является палиндромом, если:
1. Игнорировать пробелы и знаки препинания.
2. Привести все буквы к одному регистру (например, к нижнему).

Алгоритм двумя указателями:
- Левый указатель \`left = 0\`, правый \`right = length - 1\`.
- Если \`str[left]\` не буква — сдвигаем \`left++\`.
- Если \`str[right]\` не буква — сдвигаем \`right--\`.
- Сравниваем \`tolower(str[left]) == tolower(str[right])\`.
- Повторяем, пока \`left < right\`.`,
      },
      {
        id: 'sec-21-caesar-cipher',
        title: '2. Шифр Цезаря (Caesar Cipher)',
        content: `Юлий Цезарь шифровал свои военные донесения, сдвигая каждую букву алфавита на фиксированное число позиций \`K\` вперед.

Математическая формула шифрования для строчной буквы \`c\`:
\`\`\`cpp
char encrypted = 'a' + (c - 'a' + K) % 26;
\`\`\`
Разбор:
- \`c - 'a'\` превращает букву в индекс от \`0\` до \`25\` (\`'a' -> 0\`, \`'z' -> 25\`).
- \`+ K\` производит сдвиг.
- \`% 26\` делает сдвиг **циклическим**: после буквы 'z' снова идет 'a'!
- \`'a' + ...\` возвращает символ ASCII.`,
      },
      {
        id: 'sec-21-words-reversal',
        title: '3. Разворот порядка слов в предложении',
        content: `Как превратить фразу \`"Hello World C++"\` в \`"C++ World Hello"\`?
Красивый алгоритм в три шага:
1. Развернуть всю строку целиком: \`"++C dlroW olleH"\`.
2. Найти границы каждого отдельного слова и развернуть каждое слово на месте:
   \`"++C"\` -> \`"C++"\`, \`"dlroW"\` -> \`"World"\`, \`"olleH"\` -> \`"Hello"\`.
3. Результат: \`"C++ World Hello"\`!
Память: **\`O(1)\`**, время: **\`O(N)\`**!`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Отрицательный сдвиг в шифре Цезаря без коррекции модуля',
        badCode: `char decrypted = 'a' + (c - 'a' - K) % 26; // ОШИБКА: в C++ остаток от отрицательного числа отрицательный!`,
        goodCode: `char decrypted = 'a' + ((c - 'a' - K) % 26 + 26) % 26; // ПРАВИЛЬНО: добавляем 26`,
        explanation: 'В C++ оператор % для отрицательных чисел сохраняет минус. Добавление + 26 гарантирует положительный остаток.',
      },
    ],
    teacherTips: [
      'Формула (x + K) % N — это универсальный паттерн циклического сдвига в кольцевом буфере.',
      'Для токенизации строк по пробелам в C++ часто используют поток std::stringstream из библиотеки <sstream>.',
    ],
    examples: [
      {
        id: 'ex-21-1',
        title: 'Пример 1. Проверка строки на палиндром методом двух указателей',
        description: 'Эффективная проверка без копирования строки.',
        code: `#include <iostream>
#include <string>
#include <cctype>

bool isPalindrome(const std::string &s) {
    int left = 0, right = s.length() - 1;

    while (left < right) {
        while (left < right && !std::isalnum(s[left])) left++;
        while (left < right && !std::isalnum(s[right])) right--;

        if (std::tolower(s[left]) != std::tolower(s[right])) {
            return false;
        }
        left++;
        right--;
    }
    return true;
}

int main() {
    std::cout << std::boolalpha;
    std::cout << "радар: " << isPalindrome("радар") << std::endl;
    std::cout << "A man, a plan, a canal: Panama: " 
              << isPalindrome("A man, a plan, a canal: Panama") << std::endl;
    std::cout << "hello: " << isPalindrome("hello") << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: '!std::isalnum(...)', explanation: 'Пропуск всех знаков препинания и пробелов.' },
          { line: 'std::tolower(...)', explanation: 'Сравнение без учета регистра.' },
        ],
        output: `радар: true\nA man, a plan, a canal: Panama: true\nhello: false`,
        whyItWorks: 'Два указателя сходятся к центру, игнорируя мусорные символы.',
      },
      {
        id: 'ex-21-2',
        title: 'Пример 2. Шифрование строки шифром Цезаря со сдвигом на K',
        description: 'Циклическое кодирование латинских букв.',
        code: `#include <iostream>
#include <string>
#include <cctype>

std::string caesarCipher(const std::string &text, int shift) {
    std::string result = text;
    shift %= 26;

    for (int i = 0; i < result.length(); i++) {
        char c = result[i];
        if (std::islower(c)) {
            result[i] = 'a' + (c - 'a' + shift) % 26;
        } else if (std::isupper(c)) {
            result[i] = 'A' + (c - 'A' + shift) % 26;
        }
    }
    return result;
}

int main() {
    std::string original = "Attack at Dawn! (XYZ)";
    std::string encrypted = caesarCipher(original, 3);
    std::string decrypted = caesarCipher(encrypted, 26 - 3);

    std::cout << "Исходный: " << original << std::endl;
    std::cout << "Зашифрован (+3): " << encrypted << std::endl;
    std::cout << "Расшифрован: " << decrypted << std::endl;

    return 0;
}`,
        explanationLines: [
          { line: '\'a\' + (c - \'a\' + shift) % 26', explanation: 'Формула циклического сдвига по алфавиту.' },
        ],
        output: `Исходный: Attack at Dawn! (XYZ)\nЗашифрован (+3): Dwwdfn dw Gdzq! (ABC)\nРасшифрован: Attack at Dawn! (XYZ)`,
        whyItWorks: 'Буква Z циклически переходит в C, а дешифрование сдвигом (26 - shift) восстанавливает исходный текст.',
      },
      {
        id: 'ex-21-3',
        title: 'Пример 3. Токенизация: разбиение строки на слова через stringstream',
        description: 'Разделение предложения на слова по пробелам.',
        code: `#include <iostream>
#include <string>
#include <sstream>

int main() {
    std::string line = "Курс C++ в центре Ilmhona";
    std::stringstream ss(line);

    std::string word;
    int wordCount = 0;

    std::cout << "Найденные слова:\\n";
    while (ss >> word) {
        wordCount++;
        std::cout << wordCount << ". " << word << "\\n";
    }

    return 0;
}`,
        explanationLines: [
          { line: 'std::stringstream ss(line);', explanation: 'Создание строкового потока для удобного извлечения слов через >>.' },
        ],
        output: `Найденные слова:\n1. Курс\n2. C++\n3. в\n4. центре\n5. Ilmhona`,
        whyItWorks: 'Поток stringstream ведет себя как cin, но читает из строки в памяти.',
      },
      {
        id: 'ex-21-4',
        title: 'Пример 4. Удаление повторяющихся подряд символов (De-duplication)',
        description: 'Превращение "aaabbcccc" в "abc".',
        code: `#include <iostream>
#include <string>

int main() {
    std::string input = "aaabbbccccaadd";
    std::string output = "";

    for (int i = 0; i < input.length(); i++) {
        if (i == 0 || input[i] != input[i - 1]) {
            output += input[i];
        }
    }

    std::cout << "Без повторений: " << output << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'input[i] != input[i - 1]', explanation: 'Записываем символ, только если он отличается от предыдущего.' },
        ],
        output: 'Без повторений: abcad',
        whyItWorks: 'Удаляются серии одинаковых стоящих рядом букв.',
      },
      {
        id: 'ex-21-5',
        title: 'Пример 5. Простая компрессия строк RLE (Run-Length Encoding)',
        description: 'Кодирование серии: "aaabbc" -> "a3b2c1".',
        code: `#include <iostream>
#include <string>

int main() {
    std::string s = "WWWWWWAAAAAAB";
    std::string compressed = "";

    int count = 1;
    for (int i = 1; i <= s.length(); i++) {
        if (i < s.length() && s[i] == s[i - 1]) {
            count++;
        } else {
            compressed += s[i - 1];
            compressed += std::to_string(count);
            count = 1;
        }
    }

    std::cout << "Сжатая строка: " << compressed << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'std::to_string(count)', explanation: 'Преобразование числа повторов в строку.' },
        ],
        output: 'Сжатая строка: W6A6B1',
        whyItWorks: 'Классический алгоритм архивации RLE заменяет серии букв их количеством.',
      },
    ],
    practiceTasks: [
      {
        id: 't-21-1',
        difficulty: 'EASY',
        title: 'Задача 21.1: Простой палиндром слова',
        description: 'Считайте одно слово. Проверьте, является ли оно палиндромом (читается одинаково слева направо и справа налево). Выведите `YES` или `NO`.',
        inputFormat: 'Строка из одного слова.',
        outputFormat: '`YES` или `NO`.',
        sampleCases: [{ input: 'radar', output: 'YES' }, { input: 'hello', output: 'NO' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string s;\n    std::cin >> s;\n    bool ok = true;\n    for (int i = 0; i < s.length() / 2; i++) {\n        if (s[i] != s[s.length() - 1 - i]) { ok = false; break; }\n    }\n    std::cout << (ok ? "YES" : "NO") << std::endl;\n    return 0;\n}`,
        solutionCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string s;\n    std::cin >> s;\n    bool ok = true;\n    for (int i = 0; i < s.length() / 2; i++) {\n        if (s[i] != s[s.length() - 1 - i]) { ok = false; break; }\n    }\n    std::cout << (ok ? "YES" : "NO") << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'radar', expectedOutput: 'YES', isHidden: false },
          { input: 'hello', expectedOutput: 'NO', isHidden: false },
          { input: 'level', expectedOutput: 'YES', isHidden: true },
        ],
      },
      {
        id: 't-21-2',
        difficulty: 'EASY',
        title: 'Задача 21.2: Сдвиг Цезаря на 1 букву вперед',
        description: 'Дана строка строчных латинских букв. Зашифруйте ее сдвигом на 1 символ вперед: буква \'a\' станет \'b\', ..., буква \'z\' станет \'a\'.',
        inputFormat: 'Строка.',
        outputFormat: 'Зашифрованная строка.',
        sampleCases: [{ input: 'abc', output: 'bcd' }, { input: 'xyz', output: 'yza' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string s;\n    std::cin >> s;\n    for (int i = 0; i < s.length(); i++) {\n        s[i] = 'a' + (s[i] - 'a' + 1) % 26;\n    }\n    std::cout << s << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'abc', expectedOutput: 'bcd', isHidden: false },
          { input: 'xyz', expectedOutput: 'yza', isHidden: false },
        ],
      },
      {
        id: 't-21-3',
        difficulty: 'EASY',
        title: 'Задача 21.3: Разворот строки',
        description: 'Считайте строку и выведите ее символы в обратном порядке.',
        inputFormat: 'Строка.',
        outputFormat: 'Развернутая строка.',
        sampleCases: [{ input: 'Ilmhona', output: 'anohmlI' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string s;\n    std::cin >> s;\n    for (int i = s.length() - 1; i >= 0; i--) std::cout << s[i];\n    std::cout << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'Ilmhona', expectedOutput: 'anohmlI', isHidden: false },
          { input: 'Code', expectedOutput: 'edoC', isHidden: false },
        ],
      },
      {
        id: 't-21-4',
        difficulty: 'MEDIUM',
        title: 'Задача 21.4: Шифр Цезаря со сдвигом K',
        description: 'Считайте сдвиг K (0 <= K <= 25) и строку строчных букв. Выведите зашифрованную строку со сдвигом K.',
        inputFormat: 'Число K, затем строка.',
        outputFormat: 'Зашифрованная строка.',
        sampleCases: [{ input: '3\nhello', output: 'khoor' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    int k;\n    std::string s;\n    std::cin >> k >> s;\n    for (int i = 0; i < s.length(); i++) {\n        s[i] = 'a' + (s[i] - 'a' + k) % 26;\n    }\n    std::cout << s << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: '3\nhello', expectedOutput: 'khoor', isHidden: false },
          { input: '1\nzebra', expectedOutput: 'afcsb', isHidden: false },
        ],
      },
      {
        id: 't-21-5',
        difficulty: 'MEDIUM',
        title: 'Задача 21.5: Подсчет слов в предложении',
        description: 'Считайте предложение через getline. Посчитайте количество слов в нем (слова разделены одним или несколькими пробелами).',
        inputFormat: 'Строка текста.',
        outputFormat: 'Число слов.',
        sampleCases: [{ input: 'C++ is very fast language', output: '5' }],
        starterCode: `#include <iostream>\n#include <string>\n#include <sstream>\n\nint main() {\n    std::string line;\n    std::getline(std::cin, line);\n    std::stringstream ss(line);\n    std::string w;\n    int count = 0;\n    while (ss >> w) count++;\n    std::cout << count << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'C++ is very fast language', expectedOutput: '5', isHidden: false },
          { input: 'Hello World', expectedOutput: '2', isHidden: false },
        ],
      },
      {
        id: 't-21-6',
        difficulty: 'MEDIUM',
        title: 'Задача 21.6: Палиндром без учета регистра',
        description: 'Проверьте, является ли строка палиндромом, игнорируя регистр букв (\'A\' == \'a\'). Строка состоит только из букв. Выведите `YES` или `NO`.',
        inputFormat: 'Строка букв.',
        outputFormat: '`YES` или `NO`.',
        sampleCases: [{ input: 'Radar', output: 'YES' }, { input: 'Ilmhona', output: 'NO' }],
        starterCode: `#include <iostream>\n#include <string>\n#include <cctype>\n\nint main() {\n    std::string s;\n    std::cin >> s;\n    bool ok = true;\n    for (int i = 0; i < s.length() / 2; i++) {\n        if (std::tolower(s[i]) != std::tolower(s[s.length() - 1 - i])) {\n            ok = false; break;\n        }\n    }\n    std::cout << (ok ? "YES" : "NO") << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'Radar', expectedOutput: 'YES', isHidden: false },
          { input: 'Ilmhona', expectedOutput: 'NO', isHidden: false },
        ],
      },
      {
        id: 't-21-7',
        difficulty: 'HARD',
        title: 'Задача 21.7: Удаление соседних дубликатов (Сжатие)',
        description: 'Дана строка. Удалите из нее все идущие подряд одинаковые символы: строка `aaabbc` должна превратиться в `abc`.',
        inputFormat: 'Строка.',
        outputFormat: 'Строка без дубликатов.',
        sampleCases: [{ input: 'aaabbc', output: 'abc' }, { input: 'hello', output: 'helo' }],
        starterCode: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string s, res = "";\n    std::cin >> s;\n    for (int i = 0; i < s.length(); i++) {\n        if (i == 0 || s[i] != s[i - 1]) res += s[i];\n    }\n    std::cout << res << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'aaabbc', expectedOutput: 'abc', isHidden: false },
          { input: 'hello', expectedOutput: 'helo', isHidden: false },
        ],
      },
      {
        id: 't-21-8',
        difficulty: 'HARD',
        title: 'Задача 21.8: Разворот каждого слова в предложении',
        description: 'Считайте строку из слов. Разверните каждое слово задом наперед, но порядок слов оставьте прежним: `cat and dog` -> `tac dna god`.',
        inputFormat: 'Строка слов через пробел.',
        outputFormat: 'Строка с развернутыми словами.',
        sampleCases: [{ input: 'cat and dog', output: 'tac dna god' }],
        starterCode: `#include <iostream>\n#include <string>\n#include <sstream>\n#include <algorithm>\n\nint main() {\n    std::string line;\n    std::getline(std::cin, line);\n    std::stringstream ss(line);\n    std::string w;\n    bool first = true;\n    while (ss >> w) {\n        std::reverse(w.begin(), w.end());\n        if (!first) std::cout << " ";\n        std::cout << w;\n        first = false;\n    }\n    std::cout << std::endl;\n    return 0;\n}`,
        testCases: [
          { input: 'cat and dog', expectedOutput: 'tac dna god', isHidden: false },
          { input: 'hello world', expectedOutput: 'olleh dlrow', isHidden: false },
        ],
      },
    ],
    quiz: [
      {
        question: 'Какова формула циклического сдвига строчной буквы c на K позиций в шифре Цезаря?',
        options: [
          '\'a\' + (c - \'a\' + K) % 26',
          'c + K',
          '(c + K) % 100',
          '\'z\' - c + K',
        ],
        correctIndex: 0,
        explanation: 'Смещение относительно \'a\' с остатком от деления на 26 обеспечивает цикличность алфавита.',
      },
      {
        question: 'Что такое палиндром в строках?',
        options: [
          'Строка, которая читается одинаково слева направо и справа налево',
          'Строка, состоящая только из цифр',
          'Зашифрованная строка',
          'Строка максимальной длины',
        ],
        correctIndex: 0,
        explanation: 'Палиндром симметричен относительно своего центра (например, "шалаш" или "radar").',
      },
      {
        question: 'Что делает класс std::stringstream из библиотеки <sstream>?',
        options: [
          'Позволяет читать и писать в строку как в стандартный поток cin / cout',
          'Шифрует пароли',
          'Ускоряет видеокарту',
          'Сжимает файлы zip',
        ],
        correctIndex: 0,
        explanation: 'stringstream связывает буфер строки с интерфейсом потоков C++.',
      },
      {
        question: 'Как реализовать алгоритм двух указателей для проверки палиндрома?',
        options: [
          'Указатели left=0 и right=len-1 движутся навстречу друг другу, сравнивая символы',
          'Два указателя бегут в одну сторону',
          'Указатели умножаются',
          'Создается два дубликата строки',
        ],
        correctIndex: 0,
        explanation: 'Встречные указатели позволяют проверить симметрию за один проход O(N/2).',
      },
      {
        question: 'Что происходит с символом \'z\' при сдвиге на 1 в шифре Цезаря по модулю 26?',
        options: ['Он превращается в букву \'a\'', 'Вызывает ошибку', 'Превращается в пробел', 'Остается буквой \'z\''],
        correctIndex: 0,
        explanation: '25 + 1 = 26; 26 % 26 = 0, что соответствует индексу буквы \'a\'.',
      },
      {
        question: 'Какова временная сложность проверки строки на палиндром длиной N?',
        options: ['O(N) — линейная', 'O(1)', 'O(N^2)', 'O(2^N)'],
        correctIndex: 0,
        explanation: 'Алгоритм делает N/2 сравнений, что дает линейную сложность O(N).',
      },
      {
        question: 'Как дешифровать текст, зашифрованный Цезарем со сдвигом K?',
        options: [
          'Применить тот же алгоритм со сдвигом (26 - K) % 26',
          'Стереть текст',
          'Развернуть строку задом наперед',
          'Умножить на 2',
        ],
        correctIndex: 0,
        explanation: 'Сдвиг назад на K математически эквивалентен сдвигу вперед на 26 - K.',
      },
      {
        question: 'Что делает функция std::reverse(str.begin(), str.end()) из <algorithm>?',
        options: [
          'Разворачивает символы строки на месте задом наперед',
          'Удаляет строку',
          'Переводит в верхний регистр',
          'Шифрует строку',
        ],
        correctIndex: 0,
        explanation: 'std::reverse меняет порядок элементов контейнера на противоположный.',
      },
      {
        question: 'Зачем в алгоритме RLE-сжатия ("aaa" -> "a3") подсчитывать серии одинаковых символов?',
        options: [
          'Чтобы уменьшить размер текста, заменяя длинные цепочки букв счетчиком',
          'Чтобы увеличить размер файла',
          'Для проверки орфографии',
          'Это требование C++20',
        ],
        correctIndex: 0,
        explanation: 'RLE (Run-Length Encoding) — простейший метод архивации данных без потерь.',
      },
      {
        question: 'Что возвращает ss >> word из stringstream, когда слова в строке закончились?',
        options: ['false (поток переходит в состояние eof)', 'true', 'Слово "END"', 'Ошибку сбоя'],
        correctIndex: 0,
        explanation: 'Поток ввода возвращает false при достижении конца данных, завершая цикл while.',
      },
    ],
    homework: [
      {
        title: 'ДЗ 21.1: Проверка палиндрома с пробелами',
        difficulty: 'Базовый',
        description: 'Дана фраза с пробелами (например `казак`). Проверьте, является ли она палиндромом, предварительно удалив все пробелы.',
        inputFormat: 'Строка текста.',
        outputFormat: '`YES` или `NO`.',
        sample: 'YES',
      },
      {
        title: 'ДЗ 21.2: ROT13 (Шифр Цезаря со сдвигом 13)',
        difficulty: 'Средний',
        description: 'ROT13 — частный случай шифра Цезаря со сдвигом ровно на 13 позиций. Особенность ROT13 в том, что повторное применение алгоритма возвращает исходный текст (13 + 13 = 26). Зашифруйте строку с помощью ROT13.',
        inputFormat: 'Строка.',
        outputFormat: 'ROT13-шифр.',
        sample: 'uryyb',
      },
      {
        title: 'ДЗ 21.3: Сжатие строки RLE',
        difficulty: 'Повышенный',
        description: 'Напишите функцию `compressRLE(string s)`, заменяющую серии одинаковых букв на символ и число (например `aaabbc` -> `a3b2c1`).',
        inputFormat: 'Строка.',
        outputFormat: 'RLE-строка.',
        sample: 'a3b2c1',
      },
    ],
    summary: {
      takeaways: [
        'Метод двух указателей (Two Pointers) — ключевой инструмент строковых проверок.',
        'Шифр Цезаря строится на кольцевой модульной арифметике: (c - \'a\' + K) % 26.',
        'stringstream позволяет разбирать строки на токены (слова) по пробелам.',
        'Алгоритм RLE демонстрирует принципы сжатия информации без потерь.',
      ],
      keyConstructs: [
        { construct: 'Two Pointers', syntax: 'int l = 0, r = s.length() - 1;', description: 'Встречные указатели' },
        { construct: 'Цезарь', syntax: '\'a\' + (c - \'a\' + k) % 26;', description: 'Модульный сдвиг' },
        { construct: 'stringstream', syntax: 'std::stringstream ss(s); ss >> word;', description: 'Токенизация строки' },
      ],
      skillsChecklist: [
        'Умею проверять строки на палиндромы любой сложности.',
        'Умею шифровать и дешифровать текст алгоритмом Цезаря.',
        'Умею разделять текст на слова и проводить строковые трансформации.',
      ],
    },
  },
];

