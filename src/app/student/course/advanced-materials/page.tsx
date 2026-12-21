import Link from 'next/link';

export default function AdvancedCourseMaterials() {
  return <div className="page page-narrow"><article className="card card-pad">
    <Link href="/student/course?course=python-advanced" className="card-link">К курсу Python Level 1</Link>
    <h1 className="h1">Об учебных материалах</h1>
    <div className="md-content">
      <p>Источник — «Поколение Python»: курс для продвинутых. Авторы — команда BEEGEEK и соавторы, указанные на странице оригинального курса.</p>
      <ul>
        <li><a href="/student/course/materials/advanced-source">Исходный курс и авторы</a></li>
        <li><a href="https://creativecommons.org/licenses/by-sa/4.0/deed.ru">Creative Commons Attribution-ShareAlike 4.0</a></li>
        <li><a href="/student/course/materials/source-license">Условия лицензирования исходного курса</a></li>
      </ul>
      <p>В Ilmhona адаптированы оформление, служебные инструкции, навигация и автоматическая проверка отдельных упражнений. Адаптации распространяются на условиях CC BY-SA 4.0. Для внешних ресурсов могут действовать отдельные условия.</p>
    </div>
  </article></div>;
}
