import Link from 'next/link';

export default function StepikAttributionPage() {
  return <main className="page page-narrow">
    <Link href="/student/course?course=python-lvl-0" className="card-link">К курсу Python</Link>
    <h1 className="h1">Об учебных материалах</h1>
    <div className="md-content">
      <p>«Поколение Python»: курс для начинающих. Авторы курса — команда BEEGEEK.</p>
      <ul>
        <li><a href="https://stepik.org/course/58852/syllabus">Оригинальный курс и авторы на Stepik</a></li>
        <li><a href="https://creativecommons.org/licenses/by-sa/4.0/deed.ru">Creative Commons Attribution-ShareAlike 4.0</a></li>
        <li><a href="https://help.stepik.org/article/63315">Условия использования материалов Stepik</a></li>
      </ul>
      <p>Лицензия распространяется на применимые открытые материалы курса. У изображений и видеоматериалов сторонних авторов могут быть отдельные условия. Ilmhona не размещает локальные копии этих ресурсов.</p>
      <p>Ilmhona адаптировала отображение HTML, формул и кода. Внешние встраивания и сторонние изображения с неподтверждёнными правами доступны по ссылкам. Эталонные решения и дополнительные тесты с пометкой Ilmhona разработаны отдельно.</p>
      <p>Для 363 упражнений Ilmhona разработала варианты, ключи или аналогичные задания и сохранила ссылки на исходные шаги. Эти материалы отмечены в упражнениях как «Адаптация Ilmhona». Адаптации исходного материала распространяются на условиях CC BY-SA 4.0.</p>
      <p>В выгрузке отсутствуют шаги трёх закрытых уроков раздела «Новые возможности Python».</p>
    </div>
  </main>;
}
