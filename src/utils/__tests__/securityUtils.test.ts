import { describe, expect, it } from 'vitest';
import { escapeCsvTextCell } from '../csvSafe';
import { validateOptionalCpfCnpj } from '../documentValidator';

describe('Segurança CSV (Formula Injection) e validação CPF/CNPJ', () => {
  it('neutraliza células de texto que começam com =, +, - ou @', () => {
    expect(escapeCsvTextCell('=SUM(A1:A10)')).toBe("'=SUM(A1:A10)");
    expect(escapeCsvTextCell('+CMD|" /C calc"!A0')).toBe(`"'+CMD|"" /C calc""!A0"`);
    expect(escapeCsvTextCell('-2+3+cmd')).toBe("'-2+3+cmd");
    expect(escapeCsvTextCell('@SUM(1+1)')).toBe("'@SUM(1+1)");
    expect(escapeCsvTextCell('  =HYPERLINK("http://evil")')).toBe(`"'  =HYPERLINK(""http://evil"")"`);
  });

  it('preserva textos normais e escapa ponto-e-vírgula e aspas', () => {
    expect(escapeCsvTextCell('Supermercado Pão de Açúcar')).toBe('Supermercado Pão de Açúcar');
    expect(escapeCsvTextCell('Item A; Item B')).toBe('"Item A; Item B"');
  });

  it('valida CPF e CNPJ reais e rejeita sequências repetidas ou DVs inválidos', () => {
    expect(validateOptionalCpfCnpj('')).toBeNull();
    expect(validateOptionalCpfCnpj('11.222.333/0001-81')).toBeNull();
    expect(validateOptionalCpfCnpj('12.345.678/0001-95')).toBeNull();
    expect(validateOptionalCpfCnpj('111.111.111-11')).toMatch(/inválido/i);
    expect(validateOptionalCpfCnpj('00.000.000/0000-00')).toMatch(/inválido/i);
    expect(validateOptionalCpfCnpj('123.456.789-00')).toMatch(/dígito verificador/i);
    expect(validateOptionalCpfCnpj('12345')).toMatch(/11 dígitos/);
  });
});
