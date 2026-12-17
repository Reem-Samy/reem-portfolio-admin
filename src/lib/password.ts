export function passwordProblem(password: string, confirm: string) {
  if (password.length < 10) return { password: 'Use at least 10 characters.' }
  if (!/[a-z]/i.test(password) || !/\d/.test(password)) return { password: 'Include letters and at least one number.' }
  if (password !== confirm) return { confirm: 'The two passwords do not match.' }
  return null
}
