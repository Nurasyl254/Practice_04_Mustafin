import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { Text, TextInput, View } from 'react-native';
import type { ItemFormValues } from './itemSchema.ts';
import { formStyles as s } from './formStyles.ts';
export function DescriptionField({ control, errors, disabled }: {
  control: Control<ItemFormValues>; errors: FieldErrors<ItemFormValues>; disabled: boolean;
}) {
  const message = errors.description?.message;
  return <View style={s.field}>
    <Text style={s.label}>Описание</Text>
    {/* value показывает состояние формы, onChangeText обновляет его, onBlur сообщает об уходе из поля,
        ref нужен библиотеке, чтобы перевести фокус на поле с ошибкой. */}
    <Controller control={control} name="description"
      render={({ field: { value, onChange, onBlur, ref } }) => (
        <TextInput ref={ref} value={value}
          onChangeText={onChange} onBlur={onBlur}
          multiline editable={!disabled}
          style={[s.input, s.multiline, errors.description && s.inputError]}
          accessibilityLabel="Описание" accessibilityHint={message} />
      )} />
    {message ? <Text style={s.error} accessibilityRole="alert">{message}</Text> : null}
  </View>;
}
