// 本分支的发布辅助脚本：
//   version   把 package.json 的版本改成标签里的版本；没有标签时用「上游版本-baka.0」
//   manifest  生成客户端检查更新用的 latest.yml
import { readFileSync, writeFileSync } from 'fs'

const pkg = JSON.parse(readFileSync('package.json', 'utf-8'))
const tag = process.env.GITHUB_REF_TYPE === 'tag' ? process.env.GITHUB_REF_NAME : ''
const version = tag ? tag.replace(/^v/, '') : `${pkg.version}-baka.0`

if (!/^\d+\.\d+\.\d+-baka\.\d+$/.test(version)) throw new Error(`Unexpected version: ${version}`)
if (version.split('-')[0] !== pkg.version.split('-')[0]) {
  throw new Error(`Tag ${tag} does not match package.json ${pkg.version}`)
}

if (process.argv[2] === 'version') {
  writeFileSync('package.json', JSON.stringify({ ...pkg, version }, null, 2) + '\n')
} else if (process.argv[2] === 'manifest') {
  // JSON 也是合法的 YAML
  const changelog = readFileSync('.github/release-notes.md', 'utf-8')
  writeFileSync('latest.yml', JSON.stringify({ version, changelog }, null, 2) + '\n')
} else {
  throw new Error('Usage: fork-release.mjs version|manifest')
}
