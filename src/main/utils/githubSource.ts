const TOKEN_HOSTS = ['raw.githubusercontent.com', 'github.com', 'api.github.com']

/**
 * 把 GitHub 仓库或文件页面的地址换成文件本身的地址，与手机模块、路由器插件的「配置同步」一致：
 * 只填仓库时取默认分支的 config.yaml；其他地址原样返回。
 */
export function resolveGitHubSource(url: string): string {
  let parsed: URL
  try {
    parsed = new URL(url.trim())
  } catch {
    return url
  }
  if (!['github.com', 'www.github.com'].includes(parsed.hostname)) return url
  const [owner, repository, kind, ...rest] = parsed.pathname.split('/').filter(Boolean)
  if (!owner || !repository) return url
  const base = `https://raw.githubusercontent.com/${owner}/${repository.replace(/\.git$/, '')}`
  if (!kind) return `${base}/HEAD/config.yaml`
  if ((kind === 'blob' || kind === 'raw') && rest.length > 1) return `${base}/${rest.join('/')}`
  return url
}

/** 直接粘贴 GitHub 令牌时补上认证方式；已经写了 token / Bearer，或不是发给 GitHub 的，原样返回 */
export function resolveAuthorization(url: string, token: string | undefined): string | undefined {
  const value = token?.trim()
  if (!value || !/^(gh[pousr]_|github_pat_)[A-Za-z0-9_]+$/.test(value)) return token
  try {
    const { protocol, hostname } = new URL(url)
    if (protocol === 'https:' && TOKEN_HOSTS.includes(hostname)) return `token ${value}`
  } catch {
    // 地址无效时由后面的请求报错
  }
  return token
}
