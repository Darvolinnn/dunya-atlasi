// K46: kıvrık tırnak ve yapıştırma temizliği.
import { describe, expect, it } from 'vitest';
import { tirnakSec, yapistirmaTemizle } from '../src/arayuz/tirnak';

describe('kıvrık tırnak', () => {
  it('satır başında, boşluktan ve ayraçtan sonra açılış tırnağı', () => {
    for (const once of ['', ' ', '(', '—', '“']) expect(tirnakSec(once)).toBe('“');
  });
  it('harften ve noktalamadan sonra kapanış tırnağı', () => {
    for (const once of ['a', 'ş', ',', '.', '!', '?']) expect(tirnakSec(once)).toBe('”');
  });
});

describe('yapıştırma temizliği', () => {
  it('bölünmez boşlukları boşluğa, görünmez karakterleri hiçe, art arda boşlukları teke indirir', () => {
    expect(yapistirmaTemizle('Kapı açıldı.​  Rüz­gâr  girdi.﻿')).toBe('Kapı açıldı. Rüzgâr girdi.');
  });
  it('satır sonlarına ve tek boşluklara dokunmaz', () => {
    expect(yapistirmaTemizle('bir\niki üç')).toBe('bir\niki üç');
  });
});
