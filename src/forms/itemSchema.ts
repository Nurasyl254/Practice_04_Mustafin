import { z } from 'zod';
import type { Variant } from '../lib/variant.ts';
import { campusClock, realDate } from '../lib/clock.ts';
export const phoneSchema = z.string().trim().regex(/^\+7\d{10}$/, 'Введите телефон: +7 и ещё 10 цифр');
// Пустые строки допустимы в черновике; проверка отправки строже.
export const emptyForm = (config: Variant) => ({
  title: '', category: config.categories[0].id, description: '', extra: '',
  foundAt: campusClock().date, detail: '', phone: '', handedToOffice: false,
});

// Одна схема для формы (zodResolver) и для сервера (POST /api/items).
// now передаётся явно, чтобы клиент и сервер сравнивали дату по одним учебным часам UTC+5.
export function createItemSchema(config: Variant, now = new Date()) {
  const today = campusClock(now).date;
  const categoryIds = config.categories.map(category => category.id) as [string, ...string[]];
  return z.strictObject({
    title: z.string().trim()
      .min(3, 'Название: от 3 символов')
      .max(80, 'Название: до 80 символов'),
    // Принимается только ID одной из трёх категорий варианта, а не произвольное название.
    category: z.enum(categoryIds, { error: 'Выберите категорию из списка' }),
    description: z.string().trim()
      .min(5, 'Описание: от 5 символов')
      .max(500, 'Описание: до 500 символов'),
    extra: z.string().trim()
      .min(1, `${config.extraLabel}: заполните поле`)
      .max(80, `${config.extraLabel}: до 80 символов`),
    // Длины строки мало: 2026-02-31 имеет нужную длину, но такой даты нет.
    foundAt: z.string().trim()
      .refine(realDate, { error: 'Дата: существующая дата в формате ГГГГ-ММ-ДД', abort: true })
      .refine(value => value >= '2000-01-01', { error: 'Дата: не раньше 2000-01-01', abort: true })
      .refine(value => value <= today, 'Дата: не позже сегодняшней (часы UTC+5)'),
    detail: z.string().trim().max(80, 'Уточнение: до 80 символов'),
    phone: phoneSchema,
    handedToOffice: z.boolean(),
  }).superRefine((value, ctx) => {
    // Вариант 1, общежитие: у ключей поле «Комната» содержит ровно 3 цифры.
    if (config.number === 1 && value.category === 'keys' && !/^\d{3}$/.test(value.extra)) {
      ctx.addIssue({ code: 'custom', path: ['extra'], message: 'Для ключей укажите комнату: ровно 3 цифры' });
    }
  });
}

export type ItemFormValues = z.infer<ReturnType<typeof createItemSchema>>;
