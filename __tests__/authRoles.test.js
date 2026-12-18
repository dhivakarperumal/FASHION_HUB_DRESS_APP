import { isAdminRole } from '../src/Auth/authRoles';

test.each([
  ['admin', true],
  [' SuperAdmin ', true],
  ['customer', false],
  ['user', false],
  ['', false],
  [null, false],
])('identifies the %s account role', (role, expected) => {
  expect(isAdminRole(role)).toBe(expected);
});
