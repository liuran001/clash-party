import { describe, expect, it } from 'vitest'
import { resolveAuthorization, resolveGitHubSource } from './githubSource'

const RAW = 'https://raw.githubusercontent.com'

describe('resolveGitHubSource', () => {
  it.each([
    ['https://github.com/o/r', `${RAW}/o/r/HEAD/config.yaml`],
    ['https://github.com/o/r.git/', `${RAW}/o/r/HEAD/config.yaml`],
    [' https://www.github.com/o/r/blob/main/dir/a.yaml ', `${RAW}/o/r/main/dir/a.yaml`],
    ['https://github.com/o/r/raw/main/a.yaml', `${RAW}/o/r/main/a.yaml`]
  ])('%s', (input, expected) => {
    expect(resolveGitHubSource(input)).toBe(expected)
  })

  it.each([
    'https://sub.example.com/o/r',
    `${RAW}/o/r/main/a.yaml`,
    'https://github.com/o',
    'https://github.com/o/r/issues',
    'https://github.com/o/r/releases/download/v1/a.yaml',
    '/download/sub',
    ''
  ])('leaves %s alone', (input) => {
    expect(resolveGitHubSource(input)).toBe(input)
  })
})

describe('resolveAuthorization', () => {
  it('adds the scheme to a bare GitHub token sent to GitHub', () => {
    expect(resolveAuthorization(`${RAW}/o/r/HEAD/config.yaml`, ' github_pat_abc ')).toBe(
      'token github_pat_abc'
    )
  })

  it.each([
    [`${RAW}/o/r/a.yaml`, 'token github_pat_abc'],
    [`${RAW}/o/r/a.yaml`, 'Bearer ghp_abc'],
    ['https://sub.example.com/a', 'ghp_abc'],
    ['http://github.com/a', 'ghp_abc'],
    [`${RAW}/o/r/a.yaml`, undefined]
  ])('keeps the value for %s / %s', (url, token) => {
    expect(resolveAuthorization(url, token)).toBe(token)
  })
})
