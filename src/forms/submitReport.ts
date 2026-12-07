import type { UseFormSetError } from 'react-hook-form';
import type { ItemFormValues } from './itemSchema.ts';
import { isFieldName } from './contracts.ts';
import { ApiError, createItem } from '../api/client.ts';
import type { Item } from '../lib/types.ts';
export async function submitReport(values: ItemFormValues, setError: UseFormSetError<ItemFormValues>): Promise<Item | null> {
  try {
    // Успех определяет только ответ сервера: 201 с созданной находкой.
    return await createItem(values);
  } catch (error) {
    // 400 от сервера: каждое сообщение fieldErrors возвращается к своему полю.
    const fields = error instanceof ApiError ? error.fieldErrors : {};
    let placed = false;
    for (const [name, message] of Object.entries(fields)) {
      if (isFieldName(name) && message) {
        setError(name, { type: 'server', message });
        placed = true;
      }
    }
    // Ошибка без полей (сеть, 413, 501, 503): общее сообщение под формой.
    if (!placed) {
      setError('root.server', {
        type: 'server',
        message: error instanceof Error ? error.message : 'Не удалось отправить заявку. Повторите попытку.',
      });
    }
    // Значения и черновик не трогаем: пользователь исправит причину и отправит снова.
    return null;
  }
}
