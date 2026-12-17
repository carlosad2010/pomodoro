import { formatDateTime, formatMinutes, formatTime } from './time';

describe('formatTime', () => {
  it('muestra 00:00 para 0 y valores negativos', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(-5000)).toBe('00:00');
  });

  it('formatea minutos y segundos con dos dígitos', () => {
    expect(formatTime(25 * 60_000)).toBe('25:00');
    expect(formatTime(5 * 60_000)).toBe('05:00');
    expect(formatTime(61_000)).toBe('01:01');
  });

  it('redondea hacia arriba para no mostrar un segundo de menos al iniciar', () => {
    expect(formatTime(1_499_500)).toBe('25:00');
    expect(formatTime(1_499)).toBe('00:02');
    expect(formatTime(1)).toBe('00:01');
  });

  it('añade horas solo cuando hay 60 minutos o más', () => {
    expect(formatTime(59 * 60_000 + 59_000)).toBe('59:59');
    expect(formatTime(60 * 60_000)).toBe('1:00:00');
    expect(formatTime(125 * 60_000 + 5_000)).toBe('2:05:05');
  });
});

describe('formatMinutes', () => {
  it('convierte milisegundos a minutos enteros', () => {
    expect(formatMinutes(25 * 60_000)).toBe('25 min');
    expect(formatMinutes(90_000)).toBe('2 min');
    expect(formatMinutes(1000)).toBe('1 min');
  });
});

describe('formatDateTime', () => {
  it('formatea una fecha ISO válida', () => {
    const result = formatDateTime('2026-01-15T10:30:00.000Z');
    expect(result).not.toBe('—');
    expect(result.length).toBeGreaterThan(5);
  });

  it('devuelve un guion para fechas inválidas', () => {
    expect(formatDateTime('no-es-fecha')).toBe('—');
  });
});
