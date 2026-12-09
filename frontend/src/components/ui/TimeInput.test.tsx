import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, expect, test } from 'vitest';
import { normalizeTime } from '../../services/timeInput';
import { TimeInput } from './TimeInput';

afterEach(cleanup);

function TimeForm() {
  const [value, setValue] = useState('');
  const [saved, setSaved] = useState('');
  return (
    <>
      <TimeInput label="Horário" value={value} onChange={setValue} />
      <button onClick={() => setSaved(normalizeTime(value) ?? 'Horário inválido')}>Salvar</button>
      <output>{saved}</output>
    </>
  );
}

test('avança das horas para os minutos e salva o horário completo', async () => {
  const user = userEvent.setup();
  render(<TimeForm />);
  await user.type(screen.getByRole('textbox', { name: 'Horário — hora' }), '13');
  expect(screen.getByRole('textbox', { name: 'Horário — minutos' })).toHaveFocus();
  await user.keyboard('25');
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(screen.getByText('13:25')).toBeInTheDocument();
});

test('salva a hora cheia quando os minutos são omitidos', async () => {
  const user = userEvent.setup();
  render(<TimeForm />);
  await user.type(screen.getByRole('textbox', { name: 'Horário — hora' }), '10');
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(screen.getByText('10:00')).toBeInTheDocument();
});

test.each([
  ['8:5', '08:05'],
  ['00:00', '00:00'],
  ['23:59', '23:59'],
  ['24:00', null],
  ['10:75', null],
  [':25', null],
  ['', null],
])('normaliza %s sem aceitar horários fora do intervalo', (input, expected) => {
  expect(normalizeTime(input)).toBe(expected);
});
