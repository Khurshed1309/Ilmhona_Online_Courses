import Link from 'next/link';

export default function CourseMaterialsPage() {
  return <div className="page page-narrow"><article className="card card-pad">
    <Link href="/student/course?course=python-practice" className="card-link">К курсу Python</Link>
    <h1 className="h1">Об учебных материалах</h1>
    <div className="md-content">
      <p>«Поколение Python»: курс для начинающих. Авторы курса — команда BEEGEEK.</p>
      <ul>
        <li><a href="/student/course/materials/source">Оригинальный курс и авторы</a></li>
        <li><a href="https://creativecommons.org/licenses/by-sa/4.0/deed.ru">Creative Commons Attribution-ShareAlike 4.0</a></li>
        <li><a href="/student/course/materials/source-license">Условия лицензирования исходного курса</a></li>
      </ul>
      <p>Лицензия распространяется на применимые открытые материалы курса. У изображений и видеоматериалов сторонних авторов могут быть отдельные условия. Ilmhona не размещает локальные копии этих ресурсов.</p>
      <p>Ilmhona адаптировала отображение HTML, формул и кода, служебные инструкции, отдельные учебные примеры и ссылки на уроки. Внешние встраивания и сторонние изображения с неподтверждёнными правами доступны по ссылкам. Эталонные решения и дополнительные тесты с пометкой Ilmhona разработаны отдельно.</p>
      <p>Для 363 упражнений Ilmhona разработала варианты, ключи или аналогичные задания и сохранила ссылки на исходные шаги. Эти материалы отмечены в упражнениях как «Адаптация Ilmhona». Адаптации исходного материала распространяются на условиях CC BY-SA 4.0.</p>
      <p>Полные сведения об авторах, участниках проекта и истории курса доступны на <a href="/student/course/materials/authors">странице авторства</a>.</p>
      <p>В выгрузке отсутствуют шаги трёх закрытых уроков раздела «Новые возможности Python».</p>
    </div>
  </article></div>;
}
