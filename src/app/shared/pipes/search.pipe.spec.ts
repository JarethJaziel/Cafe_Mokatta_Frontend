import { SearchPipe } from './search.pipe';

describe('SearchPipe', () => {
  const pipe = new SearchPipe();
  const sample = [
    { name: 'Cafe en Grano Arabica', unit: 'kg' },
    { name: 'Leche Entera', unit: 'L' },
    { name: 'Leche Deslactosada', unit: 'L' },
    { name: 'Matcha Ceremonial', unit: 'g' },
  ];

  it('should return original array when search term is empty', () => {
    expect(pipe.transform(sample, '')).toEqual(sample);
    expect(pipe.transform([], 'Cafe')).toEqual([]);
  });

  it('should filter case-insensitively across specified properties', () => {
    const byName = pipe.transform(sample, 'leche', ['name', 'unit']);
    expect(byName.length).toBe(2);

    const byUnit = pipe.transform(sample, 'kg', ['name', 'unit']);
    expect(byUnit.length).toBe(1);
    expect(byUnit[0].name).toBe('Cafe en Grano Arabica');
  });

  it('should return empty array when nothing matches', () => {
    expect(pipe.transform(sample, 'InsumoInexistenteXYZ', ['name', 'unit'])).toEqual([]);
  });
});
