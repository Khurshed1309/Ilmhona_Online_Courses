import { LessonData } from './types';

export const week8Lessons: LessonData[] = [
  // --- УРОК 22 ---
  {
    lessonNum: 22,
    weekIndex: 7,
    title: 'Урок 22. Архитектура консольного проекта: меню, разделение логики, валидация ввода',
    shortDesc: 'Проектирование надежных консольных приложений (CLI), организация главного цикла событий (event loop), разделение ввода, вычислений и отображения, обработка ошибок потока std::cin.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Архитектурные принципы построения консольного приложения (CLI) без спагетти-кода.',
        'Паттерн Главного Цикла (Event Loop) с возможностью повторения действий и чистого выхода.',
        'Разделение ответственности: функции для ввода данных, бизнес-логики и форматированного вывода.',
        'Обработка аварийных состояний входного потока cin: cin.fail(), cin.clear(), cin.ignore().',
        'Табличное форматирование консольного вывода с помощью манипуляторов <iomanip>.',
      ],
      skills: [
        'Создание структурированного многоуровневого меню в консоли.',
        'Реализация функций валидации ввода с защитой от ввода букв вместо чисел.',
        'Выравнивание данных в виде строгих аккуратных таблиц (std::setw, std::left).',
      ],
      competencies: [
        'Понимание модульной декомпозиции проекта.',
        'Навыки написания отказоустойчивых программ, не падающих от некорректных действий пользователя.',
      ],
    },
    theorySections: [
      {
        id: 'sec-22-event-loop',
        title: '1. Паттерн Главного Цикла (Event Loop) и меню',
        content: `До сих пор наши программы выполнялись линейно: запустились, посчитали, завершились. В реальной жизни консольные утилиты работают интерактивно: показывают меню, ждут ввода пользователя, выполняют операцию и **возвращаются в меню**, пока не выбрана команда «Выход».

\`\`\`cpp
bool isRunning = true;
while (isRunning) {
    showMenu();
    int choice;
    std::cin >> choice;

    switch (choice) {
        case 1: handleAction(); break;
        case 0: isRunning = false; break;
        default: std::cout << "Неизвестная команда!\\n"; break;
    }
}
\`\`\`

Каждый пункт \`case\` должен вызывать отдельную функцию вместо накопления кода прямо внутри \`switch\`.`,
      },
      {
        id: 'sec-22-cin-fail',
        title: '2. Надежная валидация ввода: защита от зависаний std::cin',
        content: `Если программа ожидает число \`int choice;\`, а пользователь ввел буквы \`abc\`:
1. Поток \`std::cin\` перейдет в состояние ошибки (\`failbit\`).
2. В переменную запишется 0 или мусор.
3. Буфер ввода заблокируется, и следующий \`cin >>\` приведет к бесконечному циклу вывода меню!

**Стандартный алгоритм очистки потока:**
\`\`\`cpp
if (std::cin.fail()) {
    std::cin.clear();              // Сброс флага ошибки
    std::cin.ignore(10000, '\\n');   // Очистка некорректных символов до конца строки
}
\`\`\``,
      },
      {
        id: 'sec-22-iomanip',
        title: '3. Табличный вывод с манипуляторами <iomanip>',
        content: `Для профессионального вывода ведомостей используется библиотека \`<iomanip>\`:
- **\`std::setw(w)\`**: задает ширину поля для ровно одного следующего вывода.
- **\`std::left\`**: выравнивание текста по левому краю ячейки.
- **\`std::right\`**: выравнивание чисел по правому краю ячейки.
- **\`std::fixed\`** и **\`std::setprecision(n)\`**: строгий вывод n знаков после запятой для double.`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Рекурсивный перезапуск меню вызовом main()',
        badCode: `void restart() {\n    main(); // КАТАСТРОФА: переполнение стека (Stack Overflow)!\n}`,
        goodCode: `while (running) {\n    // Цикл вместо рекурсии\n}`,
        explanation: 'Стандарт ISO C++ прямо запрещает повторный вызов main(). Перезапуск меню всегда делается обычным циклом while.',
      },
      {
        title: 'Пропуск break в операторе switch-case',
        badCode: `switch (choice) {\n    case 1: doA(); // Нет break! Провалится в case 2!\n    case 2: doB(); break;\n}`,
        goodCode: `switch (choice) {\n    case 1: doA(); break;\n    case 2: doB(); break;\n}`,
        explanation: 'Без break выполнение программы продолжается в следующие секции case (fallthrough).',
      },
    ],
    teacherTips: [
      'Никогда не смешивайте в одной функции расчет данных и их вывод через std::cout.',
      'Для безопасного чтения чисел оформите отдельную функцию getValidInt(min, max).',
    ],
    examples: [
      {
        id: 'ex-22-1',
        title: 'Пример 1. Интерактивное консольное меню с циклом событий',
        description: 'Демонстрация работы Event Loop с выходом по 0.',
        code: `#include <iostream>

void showMenu() {
    std::cout << "\\n=== СИСТЕМА УПРАВЛЕНИЯ ===\\n";
    std::cout << "1. Поздороваться\\n";
    std::cout << "2. Версия системы\\n";
    std::cout << "0. Выход\\n";
    std::cout << "Выберите: ";
}

int main() {
    bool running = true;
    while (running) {
        showMenu();
        int cmd;
        if (!(std::cin >> cmd)) break;
        switch (cmd) {
            case 1: std::cout << ">> Привет, студент Ilmhona!\\n"; break;
            case 2: std::cout << ">> Версия: 1.0 (Release)\\n"; break;
            case 0: running = false; break;
            default: std::cout << ">> Неизвестная команда!\\n"; break;
        }
    }
    return 0;
}`,
        explanationLines: [
          { line: 'bool running = true;', explanation: 'Флаг активности главного цикла программы.' },
          { line: 'while (running)', explanation: 'Цикл выполняется до тех пор, пока флаг истинен.' },
          { line: 'case 0: running = false;', explanation: 'Завершение работы главного цикла.' },
        ],
        output: '=== СИСТЕМА УПРАВЛЕНИЯ ===\n1. Поздороваться\n2. Версия системы\n0. Выход\nВыберите: 1\n>> Привет, студент Ilmhona!',
        whyItWorks: 'Цикл непрерывно опрашивает пользователя, выполняет действие и снова ждет команду, не закрывая окно консоли.',
      },
      {
        id: 'ex-22-2',
        title: 'Пример 2. Безопасное считывание числа с защитой потока cin',
        description: 'Функция getSafeNumber, устойчивая к вводу буквенного мусора.',
        code: `#include <iostream>

int getSafeInt(int minVal, int maxVal) {
    int x;
    while (true) {
        if (std::cin >> x) {
            if (x >= minVal && x <= maxVal) return x;
            std::cout << "Ошибка: число вне диапазона [" << minVal << ".." << maxVal << "]!\\n";
        } else {
            std::cout << "Ошибка: введены нечисловые символы!\\n";
            std::cin.clear();
            std::cin.ignore(10000, '\\n');
        }
    }
}

int main() {
    std::cout << "Введите возраст (1..100): ";
    int age = getSafeInt(1, 100);
    std::cout << "Принято: " << age << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'std::cin.clear();', explanation: 'Сброс бита ошибки failbit.' },
          { line: "std::cin.ignore(10000, '\\n');", explanation: 'Очистка очереди ввода до конца строки.' },
        ],
        output: 'Введите возраст (1..100): abc\nОшибка: введены нечисловые символы!\n45\nПринято: 45',
        whyItWorks: 'Поток cin восстанавливается после сбоя, предотвращая зависание программы.',
      },
      {
        id: 'ex-22-3',
        title: 'Пример 3. Выравнивание колонок через манипуляторы <iomanip>',
        description: 'Форматирование строгой ведомости студентов.',
        code: `#include <iostream>
#include <iomanip>
#include <string>

int main() {
    std::string names[3] = {"Алиса", "Мухаммад", "Джамшед"};
    int scores[3] = {95, 88, 100};

    std::cout << std::left << std::setw(5) << "№"
              << std::setw(15) << "Имя"
              << std::right << std::setw(8) << "Балл" << std::endl;
    std::cout << std::string(28, '-') << std::endl;

    for (int i = 0; i < 3; ++i) {
        std::cout << std::left << std::setw(5) << (i + 1)
                  << std::setw(15) << names[i]
                  << std::right << std::setw(8) << scores[i] << std::endl;
    }
    return 0;
}`,
        explanationLines: [
          { line: 'std::setw(15)', explanation: 'Резервирует 15 символов ширины для следующего вывода.' },
          { line: 'std::left / std::right', explanation: 'Определяет привязку к левому или правому краю.' },
        ],
        output: '№    Имя             Балл\n----------------------------\n1    Алиса             95\n2    Мухаммад          88\n3    Джамшед          100',
        whyItWorks: 'setw гарантирует, что колонки не разъедутся даже при разной длине имен.',
      },
      {
        id: 'ex-22-4',
        title: 'Пример 4. Добавление записей в параллельные массивы с контролем лимита',
        description: 'Управление емкостью статического массива.',
        code: `#include <iostream>
#include <string>

const int MAX = 50;

bool addItem(std::string items[], int prices[], int& count, const std::string& name, int price) {
    if (count >= MAX) return false;
    items[count] = name;
    prices[count] = price;
    count++;
    return true;
}

int main() {
    std::string items[MAX];
    int prices[MAX];
    int count = 0;

    addItem(items, prices, count, "Кофе", 15);
    addItem(items, prices, count, "Чай", 10);
    std::cout << "Товаров: " << count << ", первый: " << items[0] << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'int& count', explanation: 'Ссылка позволяет изменять реальное количество записей.' },
          { line: 'if (count >= MAX) return false;', explanation: 'Защита от переполнения массива.' },
        ],
        output: 'Товаров: 2, первый: Кофе',
        whyItWorks: 'Функция возвращает true/false и безопасно пополняет синхронные массивы.',
      },
      {
        id: 'ex-22-5',
        title: 'Пример 5. Подтверждение действия пользователя (Y/N prompt)',
        description: 'Функция запроса подтверждения.',
        code: `#include <iostream>
#include <cctype>

bool confirm(const std::string& msg) {
    char ch;
    while (true) {
        std::cout << msg << " (y/n): ";
        if (std::cin >> ch) {
            ch = std::tolower(ch);
            if (ch == 'y') return true;
            if (ch == 'n') return false;
        }
    }
}

int main() {
    if (confirm("Сохранить файл?")) {
        std::cout << "Файл успешно сохранен!\\n";
    }
    return 0;
}`,
        explanationLines: [
          { line: 'ch = std::tolower(ch);', explanation: 'Приведение к нижнему регистру для поддержки Y и y.' },
          { line: 'if (ch == \'y\') return true;', explanation: 'Немедленный возврат флага.' },
        ],
        output: 'Сохранить файл? (y/n): y\nФайл успешно сохранен!',
        whyItWorks: 'Инкапсулирует диалог подтверждения в компактную функцию.',
      },
    ],
    practiceTasks: [
      {
        id: 'task-22-1',
        difficulty: 'EASY',
        title: 'Обработчик команд терминала',
        description: 'На вход подается последовательность целых чисел (кодов команд), оканчивающаяся 0. 1 - CREATE, 2 - READ, 3 - UPDATE, 4 - DELETE. Для любого другого числа выводить UNKNOWN. При получении 0 вывести EXIT и завершить работу.',
        inputFormat: 'Последовательность целых чисел, оканчивающаяся нулем.',
        outputFormat: 'Текстовые названия команд, каждое на новой строке.',
        starterCode: `#include <iostream>

int main() {
    int cmd;
    while (std::cin >> cmd) {
        if (cmd == 0) {
            std::cout << "EXIT" << std::endl;
            break;
        }
        // Напишите обработку switch-case
    }
    return 0;
}`,
        sampleCases: [{ input: '1 2 4 0', output: 'CREATE\nREAD\nDELETE\nEXIT' }],
        testCases: [
          { input: '1 2 4 0', expectedOutput: 'CREATE\nREAD\nDELETE\nEXIT' },
          { input: '3 9 0', expectedOutput: 'UPDATE\nUNKNOWN\nEXIT' },
          { input: '0', expectedOutput: 'EXIT' },
        ],
      },
      {
        id: 'task-22-2',
        difficulty: 'EASY',
        title: 'Счетчик успешных операций',
        description: 'Дано число N, затем N кодов операций. Код 100 означает успех. Посчитайте процент успешных операций и выведите его как целое число.',
        inputFormat: 'Число N, затем N целых чисел.',
        outputFormat: 'Одно целое число — процент от 0 до 100.',
        starterCode: `#include <iostream>

int main() {
    int n;
    if (!(std::cin >> n) || n <= 0) {
        std::cout << 0 << std::endl;
        return 0;
    }
    int ok = 0;
    for (int i = 0; i < n; ++i) {
        int code;
        std::cin >> code;
        if (code == 100) ok++;
    }
    std::cout << (ok * 100) / n << std::endl;
    return 0;
}`,
        sampleCases: [{ input: '4\n100 200 100 100', output: '75' }],
        testCases: [
          { input: '4\n100 200 100 100', expectedOutput: '75' },
          { input: '5\n200 404 500 100 100', expectedOutput: '40' },
          { input: '2\n50 60', expectedOutput: '0' },
        ],
      },
      {
        id: 'task-22-3',
        difficulty: 'EASY',
        title: 'Валидатор диапазона настроек',
        description: 'Подается последовательность чисел. Найдите первое число, которое попадает в диапазон [0..100], выведите VALID: <число> и остановитесь. Для неподходящих чисел выводите OUT OF RANGE.',
        inputFormat: 'Последовательность целых чисел.',
        outputFormat: 'Сообщения OUT OF RANGE и финальное VALID: X.',
        starterCode: `#include <iostream>

int main() {
    int val;
    while (std::cin >> val) {
        if (val >= 0 && val <= 100) {
            std::cout << "VALID: " << val << std::endl;
            break;
        } else {
            std::cout << "OUT OF RANGE" << std::endl;
        }
    }
    return 0;
}`,
        sampleCases: [{ input: '-5 120 45', output: 'OUT OF RANGE\nOUT OF RANGE\nVALID: 45' }],
        testCases: [
          { input: '-5 120 45', expectedOutput: 'OUT OF RANGE\nOUT OF RANGE\nVALID: 45' },
          { input: '0', expectedOutput: 'VALID: 0' },
          { input: '105 100', expectedOutput: 'OUT OF RANGE\nVALID: 100' },
        ],
      },
      {
        id: 'task-22-4',
        difficulty: 'MEDIUM',
        title: 'Симулятор лицевого счета',
        description: 'Начальный баланс равен 0. Дано N операций вида + X (пополнение) или - X (снятие). Если баланса недостаточно для снятия, операция отклоняется: REJECTED. При успехе выводится OK: <баланс>.',
        inputFormat: 'Число N, затем N строк вида + X или - X.',
        outputFormat: 'Результат каждой операции на отдельной строке.',
        starterCode: `#include <iostream>

int main() {
    int n;
    if (!(std::cin >> n)) return 0;
    long long balance = 0;
    for (int i = 0; i < n; ++i) {
        char op;
        long long amount;
        std::cin >> op >> amount;
        if (op == '+') {
            balance += amount;
            std::cout << "OK: " << balance << std::endl;
        } else if (op == '-') {
            if (balance >= amount) {
                balance -= amount;
                std::cout << "OK: " << balance << std::endl;
            } else {
                std::cout << "REJECTED" << std::endl;
            }
        }
    }
    return 0;
}`,
        sampleCases: [{ input: '4\n+ 500\n- 200\n- 400\n+ 50', output: 'OK: 500\nOK: 300\nREJECTED\nOK: 350' }],
        testCases: [
          { input: '4\n+ 500\n- 200\n- 400\n+ 50', expectedOutput: 'OK: 500\nOK: 300\nREJECTED\nOK: 350' },
          { input: '2\n- 100\n+ 100', expectedOutput: 'REJECTED\nOK: 100' },
        ],
      },
      {
        id: 'task-22-5',
        difficulty: 'MEDIUM',
        title: 'Калькулятор стоимости услуг',
        description: 'В прайсе 3 услуги: 1 - 150 с., 2 - 40 с., 3 - 80 с. На вход подается список выбранных услуг, оканчивающийся 0. Посчитайте общую сумму заказа.',
        inputFormat: 'Числа 1, 2, 3, завершающиеся нулем 0.',
        outputFormat: 'Одно целое число — итоговая сумма.',
        starterCode: `#include <iostream>

int main() {
    int code;
    long long total = 0;
    while (std::cin >> code && code != 0) {
        if (code == 1) total += 150;
        else if (code == 2) total += 40;
        else if (code == 3) total += 80;
    }
    std::cout << total << std::endl;
    return 0;
}`,
        sampleCases: [{ input: '1 2 1 0', output: '340' }],
        testCases: [
          { input: '1 2 1 0', expectedOutput: '340' },
          { input: '3 3 0', expectedOutput: '160' },
          { input: '0', expectedOutput: '0' },
        ],
      },
      {
        id: 'task-22-6',
        difficulty: 'MEDIUM',
        title: 'Нумерованный список записей',
        description: 'Дано число N, затем N строк. Выведите их в виде нумерованного списка: 1. Task, 2. Task.',
        inputFormat: 'Число N, затем N названий.',
        outputFormat: 'Список с номерами.',
        starterCode: `#include <iostream>
#include <string>

int main() {
    int n;
    if (!(std::cin >> n)) return 0;
    for (int i = 1; i <= n; ++i) {
        std::string s;
        std::cin >> s;
        std::cout << i << ". " << s << std::endl;
    }
    return 0;
}`,
        sampleCases: [{ input: '3\nHomework\nGym\nReading', output: '1. Homework\n2. Gym\n3. Reading' }],
        testCases: [
          { input: '3\nHomework\nGym\nReading', expectedOutput: '1. Homework\n2. Gym\n3. Reading' },
          { input: '1\nCoding', expectedOutput: '1. Coding' },
        ],
      },
      {
        id: 'task-22-7',
        difficulty: 'HARD',
        title: 'Форматирование строгой таблицы ценников',
        description: 'Дано число N, затем N пар: товар (строка) и цена (число). Выведите название товара, дополненное точками . ровно до ширины 12 символов, затем :  и цену.',
        inputFormat: 'Число N, затем N пар товар-цена.',
        outputFormat: 'Форматированные строки вида Milk........: 12.',
        starterCode: `#include <iostream>
#include <string>

int main() {
    int n;
    if (!(std::cin >> n)) return 0;
    for (int i = 0; i < n; ++i) {
        std::string name;
        int price;
        std::cin >> name >> price;
        std::string dots(12 - name.length(), '.');
        std::cout << name << dots << ": " << price << std::endl;
    }
    return 0;
}`,
        sampleCases: [{ input: '2\nMilk 12\nBread 5', output: 'Milk........: 12\nBread.......: 5' }],
        testCases: [
          { input: '2\nMilk 12\nBread 5', expectedOutput: 'Milk........: 12\nBread.......: 5' },
          { input: '1\nWatermelon 25', expectedOutput: 'Watermelon..: 25' },
        ],
      },
      {
        id: 'task-22-8',
        difficulty: 'HARD',
        title: 'Многоуровневый симулятор меню экранов',
        description: 'Экраны: 0 - MAIN, 1 - PROFILE, 2 - SETTINGS. В главном меню команда 1 открывает PROFILE, команда 2 открывает SETTINGS. В подменю команда 9 возвращает в MAIN. Команда 0 в любом экране завершает работу (DONE). Выводите текущий экран при каждом переходе.',
        inputFormat: 'Последовательность команд перехода.',
        outputFormat: 'История переходов и финальное DONE.',
        starterCode: `#include <iostream>

int main() {
    int state = 0;
    std::cout << "MAIN" << std::endl;
    int cmd;
    while (std::cin >> cmd) {
        if (cmd == 0) {
            std::cout << "DONE" << std::endl;
            break;
        }
        if (state == 0) {
            if (cmd == 1) { state = 1; std::cout << "PROFILE" << std::endl; }
            else if (cmd == 2) { state = 2; std::cout << "SETTINGS" << std::endl; }
        } else {
            if (cmd == 9) { state = 0; std::cout << "MAIN" << std::endl; }
        }
    }
    return 0;
}`,
        sampleCases: [{ input: '1 9 2 9 0', output: 'MAIN\nPROFILE\nMAIN\nSETTINGS\nMAIN\nDONE' }],
        testCases: [
          { input: '1 9 2 9 0', expectedOutput: 'MAIN\nPROFILE\nMAIN\nSETTINGS\nMAIN\nDONE' },
          { input: '2 0', expectedOutput: 'MAIN\nSETTINGS\nDONE' },
        ],
      },
    ],
    quiz: [
      {
        question: 'Что произойдет с потоком std::cin, если ожидать ввод int, а пользователь введет "abc"?',
        options: [
          'Поток выставит failbit и заблокирует чтение до вызова cin.clear()',
          'Программа сразу завершится с ошибкой Exit Code 1',
          'Буквы преобразуются в ASCII-код первого символа',
          'В переменную запишется случайное отрицательное число',
        ],
        correctIndex: 0,
        explanation: 'cin переходит в состояние ошибки и прекращает чтение до сброса флага.',
      },
      {
        question: 'Какая функция сбрасывает флаг ошибки потока std::cin?',
        options: ['std::cin.clear()', 'std::cin.reset()', 'std::cin.flush()', 'std::cin.ignore()'],
        correctIndex: 0,
        explanation: 'cin.clear() восстанавливает поток в рабочее состояние.',
      },
      {
        question: 'Зачем вызывать std::cin.ignore() после cin.clear()?',
        options: [
          'Чтобы удалить некорректные символы, оставшиеся во входном буфере',
          'Чтобы выделить память под новую переменную',
          'Чтобы закрыть поток',
          'Чтобы вывести текст на экран',
        ],
        correctIndex: 0,
        explanation: 'Без очистки буфера непрочитанные ошибочные символы снова сломают следующий ввод.',
      },
      {
        question: 'Что такое Event Loop (Главный цикл событий)?',
        options: [
          'Цикл, ожидающий команд пользователя и передающий управление нужным обработчикам',
          'Рекурсивный вызов функции main()',
          'Цикл, работающий только во время компиляции',
          'Аппаратный таймер микросхемы',
        ],
        correctIndex: 0,
        explanation: 'Event loop лежит в основе всех интерактивных программ и графических интерфейсов.',
      },
      {
        question: 'Какой манипулятор <iomanip> задает ширину следующего поля вывода?',
        options: ['std::setw(n)', 'std::setprecision(n)', 'std::width(n)', 'std::pad(n)'],
        correctIndex: 0,
        explanation: 'setw(n) задает ширину ровно для одного следующего элемента вывода.',
      },
      {
        question: 'Действует ли манипулятор std::setw() на все последующие элементы вывода?',
        options: [
          'Нет, он действует только на один непосредственно следующий вывод',
          'Да, действует до конца программы',
          'Да, действует до следующего std::endl',
          'Только на числа',
        ],
        correctIndex: 0,
        explanation: 'Ширина setw автоматически сбрасывается сразу после вывода одного значения.',
      },
      {
        question: 'Какое выравнивание задает манипулятор std::left?',
        options: [
          'Выравнивание текста по левому краю поля ширины setw',
          'Сдвиг курсора влево',
          'Удаление пробелов слева',
          'Инвертирование порядка букв',
        ],
        correctIndex: 0,
        explanation: 'std::left прижимает выводимый текст к левой границе заданной ячейки.',
      },
      {
        question: 'Почему рекурсивный вызов main() запрещен в современном C++?',
        options: [
          'По стандарту ISO C++ это неопределенное поведение, ведущее к переполнению стека',
          'Потому что main не может принимать параметры',
          'Потому что это стирает глобальные переменные',
          'Потому что main работает в другом процессе',
        ],
        correctIndex: 0,
        explanation: 'Стандарт C++ прямо запрещает рекурсивный вызов функции main.',
      },
      {
        question: 'Какой оператор C++ идеально подходит для текстового меню по кодам команд?',
        options: ['switch-case', 'goto', 'dynamic_cast', 'try-catch'],
        correctIndex: 0,
        explanation: 'switch-case обеспечивает наглядную структуру меню и высокую производительность.',
      },
      {
        question: 'Что произойдет при отсутствии break в секции case оператора switch?',
        options: [
          'Проваливание (fallthrough) — выполнение продолжится в следующий case',
          'Синтаксическая ошибка компилятора',
          'Немедленный выход из программы',
          'Сброс переменной меню в 0',
        ],
        correctIndex: 0,
        explanation: 'Без break управление перейдет к командам следующего case.',
      },
    ],
    homework: [
      {
        title: 'Консольный конвертер валют Ilmhona',
        difficulty: 'Базовый',
        description: 'Реализуйте интерактивное меню конвертера: 1 - TJS в USD, 2 - USD в TJS, 0 - Выход с валидацией положительности суммы.',
        inputFormat: 'Команда меню и сумма.',
        outputFormat: 'Сконвертированная сумма.',
        sample: '1 100 -> 9.17 USD',
      },
      {
        title: 'Защищенный ввод PIN-кода с 3 попытками',
        difficulty: 'Средний',
        description: 'Запросите 4-значный PIN. Пользователю дается 3 попытки. При вводе букв поток не должен ломаться.',
        inputFormat: 'Попытки ввода.',
        outputFormat: 'ACCESS GRANTED или LOCKED.',
        sample: '1234 -> ACCESS GRANTED',
      },
      {
        title: 'Таблица инвентаря в строгой рамке',
        difficulty: 'Повышенный',
        description: 'Выведите таблицу из 5 товаров в аккуратной рамке из символов | и - с выравниванием колонок.',
        inputFormat: '5 записей товар-цена.',
        outputFormat: 'Таблица с рамкой.',
        sample: '| Товар | Цена |',
      },
    ],
    summary: {
      takeaways: [
        'Интерактивные консольные программы работают через главный цикл событий (Event Loop), ожидающий ввода команд.',
        'Для обработки пунктов меню используется оператор switch-case с обязательными break.',
        'Защита std::cin от падения при некорректном вводе выполняется через cin.clear() и cin.ignore().',
        'Для аккуратных таблиц в консоли применяются манипуляторы <iomanip>: setw, left, right, setprecision.',
        'Функции ввода, бизнес-логики и форматированного вывода всегда следует разделять.',
      ],
      keyConstructs: [
        { construct: 'while (running) { ... }', syntax: 'Event Loop', description: 'Главный цикл интерактивного приложения' },
        { construct: 'cin.clear(); cin.ignore(...)', syntax: 'std::cin recovery', description: 'Восстановление потока ввода после ошибки' },
        { construct: 'std::setw(w)', syntax: '<iomanip>', description: 'Фиксация ширины поля вывода' },
      ],
      skillsChecklist: [
        'Построение архитектуры CLI-меню',
        'Предотвращение бесконечных циклов cin',
        'Табличное форматирование через <iomanip>',
      ],
    },
  },

  // --- УРОК 23 ---
  {
    lessonNum: 23,
    weekIndex: 7,
    title: 'Урок 23. Финальный курсовой проект «Анализатор успеваемости студентов Ilmhona»',
    shortDesc: 'Разработка комплексной системы учета успеваемости студентов: параллельные массивы, поиск, ранжирование, расчет аналитики, фильтрация отличников и должников в консольном интерфейсе.',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Объединение всех изученных концепций C++ в один завершенный проект GradeMaster.',
        'Организация хранения записей о студентах через параллельные массивы.',
        'Синхронная сортировка и поиск без потери соответствия между именами и оценками.',
        'Расчет сводной аналитики группы: средний балл, лучший студент, процент сдачи.',
        'Фильтрация подмножеств данных (отличники, группа риска на пересдачу).',
      ],
      skills: [
        'Разработка консольной информационной системы "под ключ".',
        'Синхронная сортировка параллельных массивов по убыванию баллов.',
        'Реализация поиска студентов по подстроке имени.',
      ],
      competencies: [
        'Комплексное алгоритмическое мышление.',
        'Способность проектировать многокомпонентное программное обеспечение.',
      ],
    },
    theorySections: [
      {
        id: 'sec-23-project-overview',
        title: '1. Постановка задачи курсового проекта GradeMaster',
        content: `Цель проекта — разработать систему управления успеваемостью студентов учебного центра **Ilmhona**.
Функционал системы:
1. Хранение до 100 студентов: ФИО и итоговый балл (0..100).
2. Добавление новых студентов с валидацией емкости массива.
3. Просмотр форматированной ведомости группы.
4. Расчет аналитики: средний балл, минимальный/максимальный балл, процент сдачи (балл >= 60).
5. Поиск по имени или фрагменту имени.
6. Вывод ТОП-3 лучших студентов группы.
7. Фильтрация студентов с задолженностями.`,
      },
      {
        id: 'sec-23-parallel-arrays',
        title: '2. Модель данных на параллельных массивах',
        content: `\`\`\`cpp
const int CAPACITY = 100;
std::string studentNames[CAPACITY];
int studentScores[CAPACITY];
int studentCount = 0; // Фактическое количество добавленных записей
\`\`\`
Каждому студенту соответствует индекс \`i\`: \`studentNames[i]\` и \`studentScores[i]\`.`,
      },
      {
        id: 'sec-23-sync-sort',
        title: '3. Синхронная сортировка: сохранение целостности',
        content: `При перестановке баллов **ОБЯЗАТЕЛЬНО** переставлять и имена!
\`\`\`cpp
if (scores[j] > scores[maxIdx]) {
    maxIdx = j;
}
// После нахождения максимума:
std::swap(scores[i], scores[maxIdx]);
std::swap(names[i], names[maxIdx]); // КРИТИЧЕСКИ ВАЖНО!
\`\`\``,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Рассинхронизация параллельных массивов при сортировке',
        badCode: `std::swap(scores[i], scores[j]); // Забыли поменять имена!`,
        goodCode: `std::swap(scores[i], scores[j]);\nstd::swap(names[i], names[j]); // Правильно!`,
        explanation: 'Если поменять только баллы, оценки одного студента окажутся приписаны другому человеку.',
      },
      {
        title: 'Деление на ноль при пустом списке студентов',
        badCode: `double avg = sum / count; // Если count == 0, программа упадет!`,
        goodCode: `double avg = (count > 0) ? (static_cast<double>(sum) / count) : 0.0;`,
        explanation: 'Всегда проверяйте, что количество студентов больше нуля перед делением.',
      },
    ],
    teacherTips: [
      'Ограничивайте число выводимых студентов в ТОП-3 минимумом: min(count, 3).',
      'Для поиска по подстроке используйте метод name.find(query) != std::string::npos.',
    ],
    examples: [
      {
        id: 'ex-23-1',
        title: 'Пример 1. Добавление студента с контролем емкости',
        description: 'Функция добавления с возвратом статуса успеха.',
        code: `#include <iostream>
#include <string>

const int MAX_S = 3;

bool addStudent(std::string names[], int scores[], int& count, const std::string& name, int score) {
    if (count >= MAX_S) return false;
    if (score < 0 || score > 100) return false;
    names[count] = name;
    scores[count] = score;
    count++;
    return true;
}

int main() {
    std::string names[MAX_S];
    int scores[MAX_S];
    int count = 0;

    addStudent(names, scores, count, "Алишер", 95);
    addStudent(names, scores, count, "Зарина", 88);
    std::cout << "Добавлено студентов: " << count << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'int& count', explanation: 'Передача счетчика по ссылке.' },
          { line: 'if (count >= MAX_S) return false;', explanation: 'Защита от переполнения массива.' },
        ],
        output: 'Добавлено студентов: 2',
        whyItWorks: 'Контролирует емкость и валидность оценки.',
      },
      {
        id: 'ex-23-2',
        title: 'Пример 2. Расчет комплексной аналитики группы',
        description: 'Средний балл, минимум, максимум и процент сдачи за один проход.',
        code: `#include <iostream>
#include <iomanip>

void showStats(const int scores[], int count) {
    if (count == 0) return;
    int sum = 0, mn = scores[0], mx = scores[0], passed = 0;
    for (int i = 0; i < count; ++i) {
        sum += scores[i];
        if (scores[i] < mn) mn = scores[i];
        if (scores[i] > mx) mx = scores[i];
        if (scores[i] >= 60) passed++;
    }
    double avg = static_cast<double>(sum) / count;
    std::cout << "Средний: " << std::fixed << std::setprecision(2) << avg
              << ", Макс: " << mx << ", Сдали: " << (passed * 100) / count << "%\\n";
}

int main() {
    int sc[4] = {85, 92, 55, 78};
    showStats(sc, 4);
    return 0;
}`,
        explanationLines: [
          { line: 'static_cast<double>(sum) / count', explanation: 'Вещественное деление без потери дроби.' },
        ],
        output: 'Средний: 77.50, Макс: 92, Сдали: 75%',
        whyItWorks: 'Эффективный алгоритм со сложностью O(N).',
      },
      {
        id: 'ex-23-3',
        title: 'Пример 3. Поиск студентов по подстроке имени',
        description: 'Фильтрация через std::string::find.',
        code: `#include <iostream>
#include <string>

int main() {
    std::string names[3] = {"Алишер Навои", "Алиса Селезнева", "Бободжон Гафуров"};
    std::string query = "Али";

    for (int i = 0; i < 3; ++i) {
        if (names[i].find(query) != std::string::npos) {
            std::cout << "Найден: " << names[i] << std::endl;
        }
    }
    return 0;
}`,
        explanationLines: [
          { line: 'names[i].find(query) != std::string::npos', explanation: 'Проверка наличия фрагмента.' },
        ],
        output: 'Найден: Алишер Навои\nНайден: Алиса Селезнева',
        whyItWorks: 'Находит всех студентов, содержащих заданную строку.',
      },
      {
        id: 'ex-23-4',
        title: 'Пример 4. Синхронная сортировка и вывод ТОП-3',
        description: 'Сортировка выбором по убыванию.',
        code: `#include <iostream>
#include <string>

int main() {
    std::string names[4] = {"Рустам", "Нигина", "Далер", "Шахноза"};
    int scores[4] = {72, 98, 65, 91};
    int n = 4;

    for (int i = 0; i < n - 1; ++i) {
        int best = i;
        for (int j = i + 1; j < n; ++j) {
            if (scores[j] > scores[best]) best = j;
        }
        std::swap(scores[i], scores[best]);
        std::swap(names[i], names[best]);
    }

    std::cout << "ТОП-3:\\n";
    for (int i = 0; i < 3 && i < n; ++i) {
        std::cout << i + 1 << ". " << names[i] << " (" << scores[i] << ")\\n";
    }
    return 0;
}`,
        explanationLines: [
          { line: 'std::swap(names[i], names[best]);', explanation: 'Синхронная перестановка имен.' },
        ],
        output: 'ТОП-3:\n1. Нигина (98)\n2. Шахноза (91)\n3. Рустам (72)',
        whyItWorks: 'Сортирует список от лучших к худшим.',
      },
      {
        id: 'ex-23-5',
        title: 'Пример 5. Фильтрация студентов группы риска',
        description: 'Вывод должников с расчетом дефицита баллов.',
        code: `#include <iostream>
#include <string>

int main() {
    std::string names[3] = {"Сомон", "Фируз", "Амина"};
    int scores[3] = {45, 90, 58};

    for (int i = 0; i < 3; ++i) {
        if (scores[i] < 60) {
            std::cout << names[i] << ": не хватает " << 60 - scores[i] << " б.\\n";
        }
    }
    return 0;
}`,
        explanationLines: [
          { line: 'if (scores[i] < 60)', explanation: 'Критерий попадания в группу риска.' },
        ],
        output: 'Сомон: не хватает 15 б.\nФируз: не хватает 2 б.',
        whyItWorks: 'Помогает преподавателю вовремя выявить отстающих студентов.',
      },
    ],
    practiceTasks: [
      {
        id: 'task-23-1',
        difficulty: 'EASY',
        title: 'Добавление студента в ведомость',
        description: 'Дано число N, затем N строк вида Имя Балл. Выведите ведомость в формате: 1. Имя - Балл.',
        inputFormat: 'Число N, затем N пар Имя-Балл.',
        outputFormat: 'Нумерованный список.',
        starterCode: `#include <iostream>
#include <string>

int main() {
    int n;
    if (!(std::cin >> n)) return 0;
    for (int i = 1; i <= n; ++i) {
        std::string name;
        int score;
        std::cin >> name >> score;
        std::cout << i << ". " << name << " - " << score << std::endl;
    }
    return 0;
}`,
        sampleCases: [{ input: '2\nAlisher 90\nZarina 85', output: '1. Alisher - 90\n2. Zarina - 85' }],
        testCases: [
          { input: '2\nAlisher 90\nZarina 85', expectedOutput: '1. Alisher - 90\n2. Zarina - 85' },
          { input: '1\nDaler 100', expectedOutput: '1. Daler - 100' },
        ],
      },
      {
        id: 'task-23-2',
        difficulty: 'EASY',
        title: 'Поиск лучшего студента группы',
        description: 'Дано число N, затем N записей Имя Балл. Найдите студента с максимальным баллом и выведите его имя и балл через пробел.',
        inputFormat: 'Число N, затем N пар.',
        outputFormat: 'Имя и балл лучшего студента.',
        starterCode: `#include <iostream>
#include <string>

int main() {
    int n;
    if (!(std::cin >> n) || n <= 0) return 0;
    std::string bestName;
    int bestScore = -1;
    for (int i = 0; i < n; ++i) {
        std::string name;
        int score;
        std::cin >> name >> score;
        if (score > bestScore) {
            bestScore = score;
            bestName = name;
        }
    }
    std::cout << bestName << " " << bestScore << std::endl;
    return 0;
}`,
        sampleCases: [{ input: '3\nAziz 75\nBekhzod 96\nDilnoza 88', output: 'Bekhzod 96' }],
        testCases: [
          { input: '3\nAziz 75\nBekhzod 96\nDilnoza 88', expectedOutput: 'Bekhzod 96' },
          { input: '2\nAnna 90\nOleg 90', expectedOutput: 'Anna 90' },
        ],
      },
      {
        id: 'task-23-3',
        difficulty: 'EASY',
        title: 'Средний балл группы Ilmhona',
        description: 'Дано число N и N баллов. Посчитайте средний балл с 2 знаками после запятой.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Среднее значение с 2 знаками.',
        starterCode: `#include <iostream>
#include <iomanip>

int main() {
    int n;
    if (!(std::cin >> n) || n <= 0) return 0;
    long long sum = 0;
    for (int i = 0; i < n; ++i) {
        int x;
        std::cin >> x;
        sum += x;
    }
    double avg = static_cast<double>(sum) / n;
    std::cout << std::fixed << std::setprecision(2) << avg << std::endl;
    return 0;
}`,
        sampleCases: [{ input: '3\n80 90 85', output: '85.00' }],
        testCases: [
          { input: '3\n80 90 85', expectedOutput: '85.00' },
          { input: '2\n70 75', expectedOutput: '72.50' },
        ],
      },
      {
        id: 'task-23-4',
        difficulty: 'MEDIUM',
        title: 'Подсчет отличников и должников',
        description: 'Отличник: балл >= 90. Должник: балл < 60. Дано N баллов. Выведите количество отличников и должников через пробел.',
        inputFormat: 'Число N, затем N баллов.',
        outputFormat: 'Два числа через пробел.',
        starterCode: `#include <iostream>

int main() {
    int n;
    if (!(std::cin >> n)) return 0;
    int honors = 0, debtors = 0;
    for (int i = 0; i < n; ++i) {
        int s;
        std::cin >> s;
        if (s >= 90) honors++;
        else if (s < 60) debtors++;
    }
    std::cout << honors << " " << debtors << std::endl;
    return 0;
}`,
        sampleCases: [{ input: '5\n95 50 88 92 40', output: '2 2' }],
        testCases: [
          { input: '5\n95 50 88 92 40', expectedOutput: '2 2' },
          { input: '3\n70 80 85', expectedOutput: '0 0' },
        ],
      },
      {
        id: 'task-23-5',
        difficulty: 'MEDIUM',
        title: 'Поиск студента по точному имени',
        description: 'Дано число N, затем N пар Имя Балл. Затем подается искомое имя. Выведите его балл или NOT FOUND.',
        inputFormat: 'Число N, N записей, затем искомое имя.',
        outputFormat: 'Балл или NOT FOUND.',
        starterCode: `#include <iostream>
#include <string>

int main() {
    int n;
    if (!(std::cin >> n)) return 0;
    std::string names[100];
    int scores[100];
    for (int i = 0; i < n; ++i) std::cin >> names[i] >> scores[i];
    std::string q;
    std::cin >> q;
    for (int i = 0; i < n; ++i) {
        if (names[i] == q) {
            std::cout << scores[i] << std::endl;
            return 0;
        }
    }
    std::cout << "NOT FOUND" << std::endl;
    return 0;
}`,
        sampleCases: [{ input: '3\nAlisher 85\nMadina 92\nFarrukh 78\nMadina', output: '92' }],
        testCases: [
          { input: '3\nAlisher 85\nMadina 92\nFarrukh 78\nMadina', expectedOutput: '92' },
          { input: '2\nIvan 60\nPetr 80\nSergey', expectedOutput: 'NOT FOUND' },
        ],
      },
      {
        id: 'task-23-6',
        difficulty: 'MEDIUM',
        title: 'Фильтрация списка: только сдавших',
        description: 'Дано число N, затем N пар Имя Балл. Выведите имена только тех студентов, у кого балл >= 60. Если таких нет, выведите EMPTY.',
        inputFormat: 'Число N, затем N пар.',
        outputFormat: 'Имена сдавших или EMPTY.',
        starterCode: `#include <iostream>
#include <string>

int main() {
    int n;
    if (!(std::cin >> n)) return 0;
    int count = 0;
    for (int i = 0; i < n; ++i) {
        std::string name;
        int score;
        std::cin >> name >> score;
        if (score >= 60) {
            std::cout << name << std::endl;
            count++;
        }
    }
    if (count == 0) std::cout << "EMPTY" << std::endl;
    return 0;
}`,
        sampleCases: [{ input: '3\nRustam 80\nAnis 45\nNigina 90', output: 'Rustam\nNigina' }],
        testCases: [
          { input: '3\nRustam 80\nAnis 45\nNigina 90', expectedOutput: 'Rustam\nNigina' },
          { input: '2\nUmed 30\nSuhrob 55', expectedOutput: 'EMPTY' },
        ],
      },
      {
        id: 'task-23-7',
        difficulty: 'HARD',
        title: 'Сортировка ведомости по убыванию баллов',
        description: 'Дано число N, затем N пар Имя Балл. Отсортируйте записи по убыванию баллов и выведите в формате: Имя Балл на каждой строке.',
        inputFormat: 'Число N, затем N записей.',
        outputFormat: 'Отсортированный список.',
        starterCode: `#include <iostream>
#include <string>

int main() {
    int n;
    if (!(std::cin >> n)) return 0;
    std::string names[100];
    int scores[100];
    for (int i = 0; i < n; ++i) std::cin >> names[i] >> scores[i];

    for (int i = 0; i < n - 1; ++i) {
        int best = i;
        for (int j = i + 1; j < n; ++j) {
            if (scores[j] > scores[best]) best = j;
        }
        std::swap(scores[i], scores[best]);
        std::swap(names[i], names[best]);
    }

    for (int i = 0; i < n; ++i) {
        std::cout << names[i] << " " << scores[i] << std::endl;
    }
    return 0;
}`,
        sampleCases: [{ input: '3\nAli 70\nVali 95\nSami 85', output: 'Vali 95\nSami 85\nAli 70' }],
        testCases: [
          { input: '3\nAli 70\nVali 95\nSami 85', expectedOutput: 'Vali 95\nSami 85\nAli 70' },
          { input: '2\nFirst 60\nSecond 80', expectedOutput: 'Second 80\nFirst 60' },
        ],
      },
      {
        id: 'task-23-8',
        difficulty: 'HARD',
        title: 'Полный аналитический отчет группы',
        description: 'Выведите отчет из 4 строк:\nAVG: <средний_балл_с_2_знаками>\nMAX: <имя_лучшего> <балл>\nMIN: <имя_худшего> <балл>\nPASS_RATE: <процент_сдавших>%',
        inputFormat: 'Число N, затем N записей Имя Балл.',
        outputFormat: '4 строки отчета.',
        starterCode: `#include <iostream>
#include <string>
#include <iomanip>

int main() {
    int n;
    if (!(std::cin >> n) || n <= 0) return 0;
    std::string bestName, worstName;
    int bestScore = -1, worstScore = 1000;
    long long sum = 0;
    int passed = 0;

    for (int i = 0; i < n; ++i) {
        std::string name;
        int score;
        std::cin >> name >> score;
        sum += score;
        if (score > bestScore) { bestScore = score; bestName = name; }
        if (score < worstScore) { worstScore = score; worstName = name; }
        if (score >= 60) passed++;
    }

    double avg = static_cast<double>(sum) / n;
    std::cout << "AVG: " << std::fixed << std::setprecision(2) << avg << std::endl;
    std::cout << "MAX: " << bestName << " " << bestScore << std::endl;
    std::cout << "MIN: " << worstName << " " << worstScore << std::endl;
    std::cout << "PASS_RATE: " << (passed * 100) / n << "%" << std::endl;
    return 0;
}`,
        sampleCases: [{ input: '3\nZara 100\nFarid 50\nTimur 75', output: 'AVG: 75.00\nMAX: Zara 100\nMIN: Farid 50\nPASS_RATE: 66%' }],
        testCases: [
          { input: '3\nZara 100\nFarid 50\nTimur 75', expectedOutput: 'AVG: 75.00\nMAX: Zara 100\nMIN: Farid 50\nPASS_RATE: 66%' },
          { input: '2\nOlim 80\nSalim 80', expectedOutput: 'AVG: 80.00\nMAX: Olim 80\nMIN: Olim 80\nPASS_RATE: 100%' },
        ],
      },
    ],
    quiz: [
      {
        question: 'Что такое "параллельные массивы" в C++?',
        options: [
          'Отдельные массивы одинаковой длины, элементы которых с одинаковым индексом описывают одну сущность',
          'Массивы, которые вычисляются на разных ядрах процессора',
          'Двумерные матрицы',
          'Массивы, передаваемые по значению',
        ],
        correctIndex: 0,
        explanation: 'Параллельные массивы связываются общим индексом i (например, names[i] и scores[i]).',
      },
      {
        question: 'Что произойдет, если при сортировке параллельных массивов поменять местами только баллы?',
        options: [
          'Рассинхронизация: баллы одного студента привяжутся к имени другого',
          'Компилятор выдаст ошибку "Array mismatch"',
          'Произойдет утечка памяти',
          'Массив сотрется',
        ],
        correctIndex: 0,
        explanation: 'Обязательно переставлять элементы всех параллельных массивов синхронно.',
      },
      {
        question: 'Как защитить функцию addStudent() от переполнения массива?',
        options: [
          'Проверить условие (count >= CAPACITY) перед записью в массив',
          'Использовать бесконечный цикл while',
          'Передать отрицательный размер',
          'Очистить массив перед добавлением',
        ],
        correctIndex: 0,
        explanation: 'Проверка предотвращает запись за пределы выделенного участка памяти.',
      },
      {
        question: 'Что возвращает метод str.find(query), если подстрока не найдена?',
        options: ['std::string::npos', '-1', '0', 'nullptr'],
        correctIndex: 0,
        explanation: 'std::string::npos — специальная константа максимального размера size_t.',
      },
      {
        question: 'Зачем счетчик добавленных элементов studentCount передается в функцию addStudent по ссылке (&)?',
        options: [
          'Чтобы изменения счетчика сохранились в вызывающем коде main()',
          'Чтобы функция работала быстрее',
          'Чтобы массив стал динамическим',
          'Стандарт требует передавать все числа по ссылке',
        ],
        correctIndex: 0,
        explanation: 'Ссылка дает прямой доступ к оригинальной переменной.',
      },
      {
        question: 'Какой процент сдачи покажет группа из 4 студентов с баллами 50, 70, 80, 90 при пороге 60?',
        options: ['75%', '50%', '100%', '25%'],
        correctIndex: 0,
        explanation: '3 студента из 4 набрали >= 60 баллов: (3 / 4) * 100 = 75%.',
      },
      {
        question: 'Какая временная сложность поиска студента по имени в неотсортированном массиве из N элементов?',
        options: ['O(N)', 'O(1)', 'O(log N)', 'O(N^2)'],
        correctIndex: 0,
        explanation: 'В худшем случае потребуется просмотреть все N элементов.',
      },
      {
        question: 'Какая стандартная функция C++ используется для обмена значениями двух переменных?',
        options: ['std::swap(a, b)', 'std::exchange(a, b)', 'std::move(a, b)', 'std::replace(a, b)'],
        correctIndex: 0,
        explanation: 'std::swap меняет местами значения переменных одного типа.',
      },
      {
        question: 'Что вернет целочисленное деление 15 / 2 в C++?',
        options: ['7', '7.5', '8', 'Ошибка компиляции'],
        correctIndex: 0,
        explanation: 'Деление двух int отбрасывает дробную часть.',
      },
      {
        question: 'Какое главное преимущество разделения курсового проекта на отдельные функции?',
        options: [
          'Код становится понятным, тестируемым и легким для расширения',
          'Размер exe файла уменьшается в 10 раз',
          'Компиляция происходит быстрее',
          'Устраняется необходимость подключать <iostream>',
        ],
        correctIndex: 0,
        explanation: 'Модульность — фундаментальный принцип качественной разработки ПО.',
      },
    ],
    homework: [
      {
        title: 'Удаление студента из ведомости по имени',
        difficulty: 'Базовый',
        description: 'Реализуйте функцию удаления студента. Элементы правее сдвигаются влево на 1, а count уменьшается на 1.',
        inputFormat: 'Имя для удаления.',
        outputFormat: 'DELETED или NOT FOUND.',
        sample: 'Ali -> DELETED',
      },
      {
        title: 'Медианный балл группы',
        difficulty: 'Средний',
        description: 'Отсортируйте баллы и найдите медиану (центральный элемент для нечетных, среднее двух центральных для четных).',
        inputFormat: 'N баллов.',
        outputFormat: 'Медиана с 2 знаками.',
        sample: '3\n70 80 90 -> 80.00',
      },
      {
        title: 'Группировка студентов по буквам (A, B, C, F)',
        difficulty: 'Повышенный',
        description: 'Подсчитайте число студентов с оценками A (90+), B (75..89), C (60..74), F (<60).',
        inputFormat: 'N баллов.',
        outputFormat: 'A: X, B: Y, C: Z, F: W.',
        sample: '4\n95 80 65 50 -> A: 1, B: 1, C: 1, F: 1',
      },
    ],
    summary: {
      takeaways: [
        'Финальный проект объединяет все фундаментальные инструменты C++: ветвления, циклы, массивы, строки, алгоритмы и функции.',
        'Параллельные массивы позволяют моделировать объекты без использования классов.',
        'При сортировке и удалении данных синхронность параллельных массивов должна сохраняться на 100%.',
        'Архитектура программы строится из независимых функций: ввод, обработка, аналитика, визуализация.',
        'Внимательное тестирование граничных ситуаций обеспечивает надежность продукта.',
      ],
      keyConstructs: [
        { construct: 'names[i], scores[i]', syntax: 'Параллельные массивы', description: 'Связывание разнородных свойств одного объекта общим индексом' },
        { construct: 'std::swap(a, b)', syntax: '<utility>', description: 'Синхронный обмен элементов при сортировке' },
        { construct: 'str.find(...) != std::string::npos', syntax: 'std::string', description: 'Поиск фрагмента имени' },
      ],
      skillsChecklist: [
        'Разработка комплексного CLI-приложения',
        'Синхронная сортировка параллельных массивов',
        'Расчет аналитических сводок успеваемости',
      ],
    },
  },

  // --- УРОК 24 ---
  {
    lessonNum: 24,
    weekIndex: 7,
    title: 'Урок 24. Тестирование, крайние случаи (Edge Cases), защита проекта и следующий уровень',
    shortDesc: 'Методология поиска и обработки граничных случаев (Edge Cases), защитное программирование, устранение утечек логики, отладка в IDE и дорожная карта перехода к C++ LVL 1 (ООП, указатели, STL).',
    estimatedMinutes: 90,
    goals: {
      whatLearn: [
        'Понятие граничных случаев (Edge Cases) и методика их поиска в алгоритмах.',
        'Принципы защитного программирования (Defensive Programming).',
        'Использование макроса assert для проверки программных инвариантов.',
        'Итоговая аттестация по всем темам курса C++ LVL 0.',
        'Дорожная карта следующего уровня C++ LVL 1 (ООП, указатели, контейнеры STL).',
      ],
      skills: [
        'Обнаружение скрытых багов (деление на 0, выход за границы на 1, переполнение типов).',
        'Написание надежного кода с предварительной валидацией входных аргументов.',
        'Трассировка и пошаговая отладка программ.',
      ],
      competencies: [
        'Инженерная культура и качество программного кода.',
        'Готовность к переходу на продвинутый уровень промышленной разработки на C++.',
      ],
    },
    theorySections: [
      {
        id: 'sec-24-edge-cases',
        title: '1. Граничные случаи (Edge Cases) и типичные краши',
        content: `**Edge Case (граничный случай)** — ситуация при экстремальных значениях входных данных:
1. **$N = 0$ (пустой ввод)**: попытка рассчитать среднее приводит к \`sum / 0\` (Floating Point Exception — крах процесса).
2. **$N = 1$ (один элемент)**: циклы поиска второго максимума или сортировки могут выйти за границы.
3. **Все элементы отрицательные**: инициализация \`int max = 0;\` приведет к неверному ответу.
4. **Переполнение int**: сумма больших чисел превышает $2 \\times 10^9$. Нужен \`long long\`.
5. **Остаток символа '\\n'**: после \`cin >> x\` вызов \`getline\` считывает пустую строку.`,
      },
      {
        id: 'sec-24-defensive',
        title: '2. Защитное программирование и макрос assert',
        content: `Защитное программирование предполагает раннюю проверку предусловий:
\`\`\`cpp
double getAverage(const int arr[], int n) {
    if (n <= 0) return 0.0; // Early return предотвращает крах
    // ...
}
\`\`\`
Макрос \`assert\` из библиотеки \`<cassert>\` проверяет условие в процессе отладки:
\`\`\`cpp
#include <cassert>
assert(index >= 0 && index < size);
\`\`\``,
      },
      {
        id: 'sec-24-next-level',
        title: '3. Дорожная карта: Что ждет вас на C++ LVL 1',
        content: `Поздравляем с завершением базового курса! На следующем уровне **C++ LVL 1 в Ilmhona**:
1. **Указатели и динамическая память**: операторы \`new\`, \`delete\`, адреса памяти (\`*\`, \`&\`), умные указатели \`std::unique_ptr\`.
2. **Объектно-Ориентированное Программирование (ООП)**: классы, конструкторы, инкапсуляция, наследование и полиморфизм.
3. **Контейнеры STL**: \`std::vector\`, \`std::map\`, алгоритмы \`<algorithm>\`.
4. **Файловая система**: чтение и запись файлов на диск через \`<fstream>\`.
5. **Сборка проектов**: заголовочные файлы (\`.h\`), реализация (\`.cpp\`), системы сборки CMake.`,
      },
    ],
    beginnerMistakes: [
      {
        title: 'Инициализация максимума нулем вместо первого элемента',
        badCode: `int max = 0;\nfor (int x : arr) if (x > max) max = x; // Ошибка, если все числа < 0!`,
        goodCode: `int max = arr[0]; // Инициализация реальным элементом массива!`,
        explanation: 'Если все числа в массиве отрицательные, переменная останется равной 0, что ложно.',
      },
      {
        title: 'Off-by-one ошибка выхода за границы массива',
        badCode: `for (int i = 0; i <= n; ++i) // <= n — обращение к несуществующему arr[n]!`,
        goodCode: `for (int i = 0; i < n; ++i) // < n — ровно n элементов от 0 до n-1`,
        explanation: 'Для массива размера n допустимы индексы 0..n-1. Индекс n находится за пределами памяти.',
      },
    ],
    teacherTips: [
      'Всегда проверяйте свои алгоритмы на 3 крайних тестах: пустой ввод (0), один элемент (1) и одинаковые элементы.',
      'Используйте long long для сумм и произведений, чтобы избежать переполнения.',
    ],
    examples: [
      {
        id: 'ex-24-1',
        title: 'Пример 1. Защита от деления на ноль при N = 0',
        description: 'Безопасная функция расчета среднего значения.',
        code: `#include <iostream>

double safeAverage(const int arr[], int n) {
    if (n <= 0) {
        std::cout << "[Предупреждение] Пустой массив!\\n";
        return 0.0;
    }
    long long sum = 0;
    for (int i = 0; i < n; ++i) sum += arr[i];
    return static_cast<double>(sum) / n;
}

int main() {
    int empty[1] = {0};
    std::cout << "Среднее: " << safeAverage(empty, 0) << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'if (n <= 0) return 0.0;', explanation: 'Ранний возврат защищает от деления на ноль.' },
        ],
        output: '[Предупреждение] Пустой массив!\nСреднее: 0',
        whyItWorks: 'Предотвращает аппаратный сбой процессора при вычислении деления на ноль.',
      },
      {
        id: 'ex-24-2',
        title: 'Пример 2. Очистка буфера между cin >> и getline',
        description: 'Устранение бага с пропуском строки ФИО.',
        code: `#include <iostream>
#include <string>

int main() {
    int id;
    std::cout << "Введите ID: ";
    std::cin >> id;

    std::cin.ignore(10000, '\\n'); // Проглатываем перевод строки!

    std::string name;
    std::cout << "Введите имя: ";
    std::getline(std::cin, name);

    std::cout << "ID: " << id << ", Имя: " << name << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: "std::cin.ignore(10000, '\\n');", explanation: 'Удаляет символ перевода строки из буфера.' },
        ],
        output: 'Введите ID: 42\nВведите имя: Рустам\nID: 42, Имя: Рустам',
        whyItWorks: 'Без ignore getline считал бы пустую строку.',
      },
      {
        id: 'ex-24-3',
        title: 'Пример 3. Поиск максимума среди отрицательных чисел',
        description: 'Корректная инициализация значением arr[0].',
        code: `#include <iostream>

int findMax(const int arr[], int n) {
    if (n <= 0) return 0;
    int mx = arr[0];
    for (int i = 1; i < n; ++i) {
        if (arr[i] > mx) mx = arr[i];
    }
    return mx;
}

int main() {
    int a[3] = {-50, -10, -30};
    std::cout << "Максимум: " << findMax(a, 3) << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'int mx = arr[0];', explanation: 'Инициализация первым фактическим числом.' },
        ],
        output: 'Максимум: -10',
        whyItWorks: 'Работает правильно независимо от знака чисел.',
      },
      {
        id: 'ex-24-4',
        title: 'Пример 4. Валидация инвариантов через assert',
        description: 'Проверка аргументов на этапе отладки.',
        code: `#include <iostream>
#include <cassert>

int factorial(int n) {
    assert(n >= 0 && n <= 12);
    int res = 1;
    for (int i = 2; i <= n; ++i) res *= i;
    return res;
}

int main() {
    std::cout << "5! = " << factorial(5) << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'assert(n >= 0 && n <= 12);', explanation: 'Прерывание программы при недопустимых входных данных.' },
        ],
        output: '5! = 120',
        whyItWorks: 'Помогает мгновенно обнаружить баг в логике на этапе тестирования.',
      },
      {
        id: 'ex-24-5',
        title: 'Пример 5. Безопасный ограничитель диапазона clamp',
        description: 'Удержание значения в строгих границах.',
        code: `#include <iostream>

int clamp(int x, int low, int high) {
    if (x < low) return low;
    if (x > high) return high;
    return x;
}

int main() {
    std::cout << clamp(150, 0, 100) << " " << clamp(-20, 0, 100) << std::endl;
    return 0;
}`,
        explanationLines: [
          { line: 'if (x < low) return low;', explanation: 'Ограничение снизу.' },
        ],
        output: '100 0',
        whyItWorks: 'Гарантирует попадание переменной в допустимый интервал.',
      },
    ],
    practiceTasks: [
      {
        id: 'task-24-1',
        difficulty: 'EASY',
        title: 'Безопасное среднее при возможном N = 0',
        description: 'Дано число N (N >= 0), затем N чисел. Выведите среднее с 2 знаками. Если N = 0, программа не должна падать — выведите 0.00.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Вещественное число с 2 знаками.',
        starterCode: `#include <iostream>
#include <iomanip>

int main() {
    int n;
    if (!(std::cin >> n) || n <= 0) {
        std::cout << "0.00" << std::endl;
        return 0;
    }
    long long sum = 0;
    for (int i = 0; i < n; ++i) {
        int x;
        std::cin >> x;
        sum += x;
    }
    double avg = static_cast<double>(sum) / n;
    std::cout << std::fixed << std::setprecision(2) << avg << std::endl;
    return 0;
}`,
        sampleCases: [{ input: '0', output: '0.00' }],
        testCases: [
          { input: '0', expectedOutput: '0.00' },
          { input: '3\n10 20 30', expectedOutput: '20.00' },
          { input: '2\n5 6', expectedOutput: '5.50' },
        ],
      },
      {
        id: 'task-24-2',
        difficulty: 'EASY',
        title: 'Защищенный калькулятор деления',
        description: 'Даны два числа A и B. Выведите результат вещественного деления A / B с 2 знаками. Если B = 0, выведите ZERO DIVISION ERROR.',
        inputFormat: 'Два числа A и B.',
        outputFormat: 'Результат или сообщение об ошибке.',
        starterCode: `#include <iostream>
#include <iomanip>

int main() {
    long long a, b;
    if (!(std::cin >> a >> b)) return 0;
    if (b == 0) {
        std::cout << "ZERO DIVISION ERROR" << std::endl;
    } else {
        double res = static_cast<double>(a) / b;
        std::cout << std::fixed << std::setprecision(2) << res << std::endl;
    }
    return 0;
}`,
        sampleCases: [{ input: '10 2', output: '5.00' }],
        testCases: [
          { input: '10 2', expectedOutput: '5.00' },
          { input: '7 0', expectedOutput: 'ZERO DIVISION ERROR' },
          { input: '5 2', expectedOutput: '2.50' },
        ],
      },
      {
        id: 'task-24-3',
        difficulty: 'EASY',
        title: 'Максимум среди строго отрицательных чисел',
        description: 'Дано число N (N > 0), затем N целых чисел. Найдите максимум.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Максимальное число.',
        starterCode: `#include <iostream>

int main() {
    int n;
    if (!(std::cin >> n) || n <= 0) return 0;
    int first;
    std::cin >> first;
    int mx = first;
    for (int i = 1; i < n; ++i) {
        int x;
        std::cin >> x;
        if (x > mx) mx = x;
    }
    std::cout << mx << std::endl;
    return 0;
}`,
        sampleCases: [{ input: '3\n-100 -20 -50', output: '-20' }],
        testCases: [
          { input: '3\n-100 -20 -50', expectedOutput: '-20' },
          { input: '1\n-5', expectedOutput: '-5' },
          { input: '4\n-10 0 5 -2', expectedOutput: '5' },
        ],
      },
      {
        id: 'task-24-4',
        difficulty: 'MEDIUM',
        title: 'Ограничитель диапазона (Clamp)',
        description: 'Даны числа X, Low, High. Если X < Low -> Low. Если X > High -> High. Иначе X.',
        inputFormat: 'Три целых числа.',
        outputFormat: 'Значение после clamp.',
        starterCode: `#include <iostream>

int main() {
    long long x, low, high;
    if (std::cin >> x >> low >> high) {
        if (x < low) std::cout << low << std::endl;
        else if (x > high) std::cout << high << std::endl;
        else std::cout << x << std::endl;
    }
    return 0;
}`,
        sampleCases: [{ input: '150 0 100', output: '100' }],
        testCases: [
          { input: '150 0 100', expectedOutput: '100' },
          { input: '-20 0 100', expectedOutput: '0' },
          { input: '45 0 100', expectedOutput: '45' },
        ],
      },
      {
        id: 'task-24-5',
        difficulty: 'MEDIUM',
        title: 'Безопасное чтение ФИО после чисел',
        description: 'На первой строке число ID, на второй — ФИО с пробелами. Выведите: ID: <id>, NAME: <fio>.',
        inputFormat: 'Число ID, затем строка.',
        outputFormat: 'Строка вида ID: 101, NAME: Rustam Karimov.',
        starterCode: `#include <iostream>
#include <string>

int main() {
    int id;
    if (!(std::cin >> id)) return 0;
    std::cin.ignore(10000, '\n');
    std::string name;
    std::getline(std::cin, name);
    std::cout << "ID: " << id << ", NAME: " << name << std::endl;
    return 0;
}`,
        sampleCases: [{ input: '101\nRustam Karimov', output: 'ID: 101, NAME: Rustam Karimov' }],
        testCases: [
          { input: '101\nRustam Karimov', expectedOutput: 'ID: 101, NAME: Rustam Karimov' },
          { input: '7\nJames Bond', expectedOutput: 'ID: 7, NAME: James Bond' },
        ],
      },
      {
        id: 'task-24-6',
        difficulty: 'MEDIUM',
        title: 'Защита от целочисленного переполнения суммы',
        description: 'Дано число N, затем N чисел до 1 000 000 000. Посчитайте сумму в 64-битном типе данных.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Точная 64-битная сумма.',
        starterCode: `#include <iostream>

int main() {
    int n;
    if (!(std::cin >> n)) return 0;
    long long sum = 0;
    for (int i = 0; i < n; ++i) {
        long long val;
        std::cin >> val;
        sum += val;
    }
    std::cout << sum << std::endl;
    return 0;
}`,
        sampleCases: [{ input: '3\n1000000000 1000000000 1000000000', output: '3000000000' }],
        testCases: [
          { input: '3\n1000000000 1000000000 1000000000', expectedOutput: '3000000000' },
          { input: '2\n2000000000 2000000000', expectedOutput: '4000000000' },
        ],
      },
      {
        id: 'task-24-7',
        difficulty: 'HARD',
        title: 'Проверка упорядоченности с учетом дубликатов',
        description: 'Дано число N (N >= 1), затем N чисел. Проверьте, неубывает ли массив (arr[i] <= arr[i+1]). Выведите YES или NO. Для N = 1 выводить YES.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'YES или NO.',
        starterCode: `#include <iostream>

int main() {
    int n;
    if (!(std::cin >> n) || n <= 0) return 0;
    int prev;
    std::cin >> prev;
    bool sorted = true;
    for (int i = 1; i < n; ++i) {
        int cur;
        std::cin >> cur;
        if (cur < prev) sorted = false;
        prev = cur;
    }
    std::cout << (sorted ? "YES" : "NO") << std::endl;
    return 0;
}`,
        sampleCases: [{ input: '4\n1 2 2 5', output: 'YES' }],
        testCases: [
          { input: '4\n1 2 2 5', expectedOutput: 'YES' },
          { input: '3\n1 5 3', expectedOutput: 'NO' },
          { input: '1\n99', expectedOutput: 'YES' },
        ],
      },
      {
        id: 'task-24-8',
        difficulty: 'HARD',
        title: 'Итоговый экзаменационный тест C++ LVL 0',
        description: 'Дано число N, затем N чисел. Найдите второе по величине УНИКАЛЬНОЕ число в массиве (строго меньше абсолютного максимума). Если строго второго максимума нет (все элементы равны или N < 2), выведите NO SECOND MAX.',
        inputFormat: 'Число N, затем N чисел.',
        outputFormat: 'Второй максимум или NO SECOND MAX.',
        starterCode: `#include <iostream>

int main() {
    int n;
    if (!(std::cin >> n) || n < 2) {
        std::cout << "NO SECOND MAX" << std::endl;
        return 0;
    }
    int arr[100];
    for (int i = 0; i < n; ++i) std::cin >> arr[i];

    int max1 = arr[0];
    for (int i = 1; i < n; ++i) if (arr[i] > max1) max1 = arr[i];

    bool found = false;
    int max2 = -2000000000;
    for (int i = 0; i < n; ++i) {
        if (arr[i] < max1) {
            if (!found || arr[i] > max2) {
                max2 = arr[i];
                found = true;
            }
        }
    }

    if (found) std::cout << max2 << std::endl;
    else std::cout << "NO SECOND MAX" << std::endl;
    return 0;
}`,
        sampleCases: [{ input: '5\n10 40 20 40 30', output: '30' }],
        testCases: [
          { input: '5\n10 40 20 40 30', expectedOutput: '30' },
          { input: '3\n5 5 5', expectedOutput: 'NO SECOND MAX' },
          { input: '2\n100 200', expectedOutput: '100' },
        ],
      },
    ],
    quiz: [
      {
        question: 'Что происходит в C++ при целочисленном делении на 0 во время выполнения?',
        options: [
          'Аварийное завершение программы (SIGFPE / Crash)',
          'Возвращается Infinity',
          'Возвращается 0',
          'Компилятор пропускает эту строку',
        ],
        correctIndex: 0,
        explanation: 'Деление целого числа на 0 вызывает исключение процессора и падение процесса.',
      },
      {
        question: 'Почему поиск максимума нельзя начинать с "int max = 0;", если числа могут быть отрицательными?',
        options: [
          'Если все числа отрицательные, программа ошибочно вернет 0',
          '0 зарезервирован под nullptr',
          'Компилятор выдаст ошибку инициализации',
          'Массив сотрется',
        ],
        correctIndex: 0,
        explanation: '0 окажется больше всех отрицательных чисел массива, дав ошибочный результат.',
      },
      {
        question: 'Для чего используется макрос assert из библиотеки <cassert>?',
        options: [
          'Для проверки истинности условий и аварийной остановки с отладочной информацией при их нарушении',
          'Для ускорения вычислений',
          'Для вывода в консоль вместо cout',
          'Для выделения памяти',
        ],
        correctIndex: 0,
        explanation: 'assert проверяет программные инварианты во время отладки.',
      },
      {
        question: 'Что такое ошибка "Off-by-one" (ошибка на единицу)?',
        options: [
          'Выход за границы массива на 1 элемент из-за неверного условия цикла (например, <= вместо <)',
          'Случайное прибавление 1',
          'Несовпадение версии компилятора',
          'Нехватка 1 байта памяти',
        ],
        correctIndex: 0,
        explanation: 'Off-by-one — выход за границы из-за условия i <= size вместо i < size.',
      },
      {
        question: 'Какое максимальное значение приблизительно вмещает 32-битный знаковый int?',
        options: ['Около 2.14 миллиардов (2 * 10^9)', 'Около 32 000', 'Около 9 квинтиллионов', 'Бесконечность'],
        correctIndex: 0,
        explanation: 'Диапазон signed 32-bit int: от -2^31 до +2^31 - 1.',
      },
      {
        question: 'Какой тип данных следует использовать, если сумма чисел в задаче может достигать 10^12?',
        options: ['long long', 'int', 'short', 'float'],
        correctIndex: 0,
        explanation: 'long long вмещает числа до ~9 * 10^18.',
      },
      {
        question: 'Что произойдет при обращении к arr[10], если массив объявлен как int arr[10]?',
        options: [
          'Undefined Behavior — выход за границы памяти, так как индексы идут от 0 до 9',
          'Вернется последний элемент',
          'Массив расширится до 11 элементов',
          'Вернется 0',
        ],
        correctIndex: 0,
        explanation: 'Индексация 0-based. Для размера 10 допустимы индексы 0..9. arr[10] — выход за границы!',
      },
      {
        question: 'Что такое "защитное программирование" (defensive programming)?',
        options: [
          'Стиль кода с обязательной валидацией входных аргументов и обработкой потенциальных сбоев',
          'Шифрование исходного кода',
          'Написание программ только под защищенные ОС',
          'Отказ от функций',
        ],
        correctIndex: 0,
        explanation: 'Защитное программирование гарантирует стабильность софта при любых входных данных.',
      },
      {
        question: 'Какая ключевая концепция будет изучаться на курсе C++ LVL 1?',
        options: [
          'ООП (классы, объекты, наследование), указатели, динамическая память и библиотека STL',
          'Установка Windows',
          'HTML и CSS',
          'Пайка микросхем',
        ],
        correctIndex: 0,
        explanation: 'Курс C++ LVL 1 переходит к объектно-ориентированному программированию и памяти.',
      },
      {
        question: 'Какая библиотека C++ используется для чтения и записи файлов на диск?',
        options: ['<fstream>', '<iostream>', '<iomanip>', '<cmath>'],
        correctIndex: 0,
        explanation: '<fstream> предоставляет файловые потоки ifstream и ofstream.',
      },
    ],
    homework: [
      {
        title: 'Стресс-тестирование сортировки на крайних случаях',
        difficulty: 'Базовый',
        description: 'Проверьте сортировку на массиве одинаковых чисел, строго убывающем массиве и массиве из 0 и 1 элементов.',
        inputFormat: 'Тестовые массивы.',
        outputFormat: 'Корректно отсортированные последовательности.',
        sample: '5 5 5 -> 5 5 5',
      },
      {
        title: 'Калькулятор факториала с защитой от переполнения',
        difficulty: 'Средний',
        description: 'Если N > 20, выведите OVERFLOW RISK и не производите расчет.',
        inputFormat: 'Число N.',
        outputFormat: 'Факториал или предупреждение.',
        sample: '25 -> OVERFLOW RISK',
      },
      {
        title: 'Портфолио выпускника Ilmhona',
        difficulty: 'Повышенный',
        description: 'Соберите все созданные алгоритмы (поиск, сортировки, палиндромы, GradeMaster) в один проект с главным меню.',
        inputFormat: 'Команды меню.',
        outputFormat: 'Интерактивная работа выбранных модулей.',
        sample: '1 -> Запуск GradeMaster',
      },
    ],
    summary: {
      takeaways: [
        'Тестирование граничных случаев (Edge Cases) — признак профессионального разработчика.',
        'Всегда проверяйте размер массива перед расчетом среднего, делением или поиском экстремумов.',
        'Инициализируйте переменные поиска экстремумов фактическими значениями из массива, а не нулями.',
        'Используйте long long для суммирования больших величин и cin.ignore() при чередовании cin и getline.',
        'Поздравляем с успешным завершением базового курса C++ LVL 0 в учебном центре Ilmhona!',
      ],
      keyConstructs: [
        { construct: 'if (n <= 0) return ...', syntax: 'Early Return', description: 'Защита от деления на 0 при пустых данных' },
        { construct: 'assert(...)', syntax: '<cassert>', description: 'Проверка инвариантов алгоритма при отладке' },
        { construct: 'long long sum', syntax: '64-bit int', description: 'Предотвращение целочисленного переполнения' },
      ],
      skillsChecklist: [
        'Предотвращение критических крашей (Off-by-one, деление на 0)',
        'Защитное программирование и валидация через assert',
        'Готовность к переходу на уровень C++ LVL 1 (ООП, указатели, STL)',
      ],
    },
  },
];
