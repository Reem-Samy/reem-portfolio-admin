import { text } from './format'
import type { Row } from './types'

export interface SkillNameSource {
  id: number
  name: string
}

export function validateSkill(values: Row, current: SkillNameSource | null, skills: SkillNameSource[] | undefined): Record<string, string> {
  const errors: Record<string, string> = {}
  const name = text(values.name).trim().toLowerCase()
  if (name && skills?.some((skill) => skill.id !== current?.id && skill.name.trim().toLowerCase() === name)) errors.name = 'This skill already exists.'
  return errors
}

export function validateToolLinks(values: Row): Record<string, string> {
  const errors: Record<string, string> = {}
  if (values.section !== 'core') return errors
  const main = ((values.primary as unknown[]) ?? []).map(text)
  const supporting = ((values.secondary as unknown[]) ?? []).map(text)
  if (main.some((id) => supporting.includes(id))) errors.secondary = 'A tool can be a main tool or a supporting tool for this skill, not both. Remove it from one list.'
  return errors
}
