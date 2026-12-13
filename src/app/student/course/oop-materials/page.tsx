import Link from 'next/link';
import { courseHref, OOP_PYTHON_COURSE } from '@/lib/courses';

export default function OopMaterials() {
  return <main className="page page-narrow">
    <Link href={courseHref(OOP_PYTHON_COURSE)} className="card-link">К курсу Python OOP</Link>
    <h1 className="h1">Об учебных материалах Python OOP</h1>
    <div className="md-content">
      <p>Автор исходного курса «ООП Python» — Usupov Kurban. Ilmhona перенесла материалы и варианты ответов, восстановила учебные каркасы и подготовила собственные ключи, эталонные решения и проверки. В условиях упражнений отмечены уточнения редакции.</p>
      <p>В этой тестовой редакции за полностью решённое задание начисляется один балл. Опросы позволяют выразить мнение и приносят ноль баллов.</p>
      <p>Для открытых бесплатных материалов Stepik указывает лицензию CC BY-SA 4.0. Доступность уроков и применимость лицензии к полному снимку требуют подтверждения перед распространением.</p>
      <ul>
        <li><a href="https://stepik.org/course/272786/syllabus">Исходный курс и программа</a></li>
        <li><a href="https://stepik.org/users/971645856">Профиль автора</a></li>
        <li><a href="https://help.stepik.org/article/63315">Условия использования материалов</a></li>
        <li><a href="https://creativecommons.org/licenses/by-sa/4.0/deed.ru">Текст лицензии CC BY-SA 4.0</a></li>
      </ul>
    </div>
  </main>;
}
