import { formError, certificateId } from './fields';
// Run with npm test from backend.
describe('form validation', () => {
  test.each(['123', 'Ayesha1', '  ', '<>', 'A--B'])(
    'reject invalid name %s',
    (fullName) => expect(formError({ fullName })).toBeTruthy(),
  );
  test.each(['María Khan', 'علی رضا', 'O’Neil', 'A. Khan', 'Anne-Marie'])(
    'accept name %s',
    (fullName) => expect(formError({ fullName })).toBe(''),
  );
  test.each([
    { skills: ['React', 'react'] },
    { password: 'simple' },
    { portfolioUrl: 'javascript:bad' },
    { experienceYears: -1 },
    { durationMinutes: 0 },
    { dueDate: '2000-01-01' },
    { type: 'MCQ', options: ['A', 'B'], correctAnswer: 'C' },
    { companyName: '   ' },
    { answers: [{ questionId: '1' }, { questionId: '1' }] },
  ])('reject malformed form %j', (body) =>
    expect(formError(body, true)).toBeTruthy(),
  );
  it('accepts optional fields and technical skills', () =>
    expect(
      formError({ headline: '', skills: ['C++', 'C#', '.NET', 'SQL'] }),
    ).toBe(''));
  it('accepts both certificate formats', () => {
    expect(certificateId.test('SA-2025-0FECA132')).toBe(true);
    expect(certificateId.test('SA-12345678-1234-4321-8345-123456789ABC')).toBe(
      true,
    );
    expect(certificateId.test('SA-000')).toBe(false);
  });
});
