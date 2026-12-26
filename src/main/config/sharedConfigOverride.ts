// 首次安装时预置的覆写：手机、路由器与电脑共用一份配置时，去掉只对手机、路由器有意义的部分。
// 内容与 mihomo-frontends 仓库的 desktop/override.js 一致。只在首次生成覆写列表时写入，
// 之后和普通本地覆写一样，可以编辑、停用或删除。
export const SHARED_CONFIG_OVERRIDE: Omit<IOverrideItem, 'updated'> = {
  id: 'shared-config',
  name: '共用配置适配',
  type: 'local',
  ext: 'js',
  global: true
}

export const SHARED_CONFIG_SCRIPT = String.raw`// 桌面端（Clash Party 等）覆写脚本：让手机、路由器与电脑共用同一份 mihomo 配置。
// 只处理跟设备有关的部分；订阅、节点、策略组、规则、规则集与 DNS 上游原样保留。
// TUN 开关、端口、面板地址由客户端自己的设置决定，这里不写。
// 由客户端在沙箱里执行，只能用标准 JavaScript，不能 require。

// 电脑上通常装着官方 Tailscale 客户端，默认去掉配置里的 tailscale 出站，Tailnet 地址直连并绕过 TUN。
// 没装官方客户端、想让 mihomo 自己登录 Tailscale 时改成 true（设备名用这台电脑的名字）
const KEEP_TAILSCALE = false;

// 透明代理入站：电脑上由客户端的 TUN 或系统代理接管流量
const PLATFORM_LISTENERS = ['ebpf', 'tproxy', 'redir', 'tun'];
// 只对手机、路由器有意义，或指向那台设备网卡的顶层设置
const PLATFORM_KEYS = ['ebpf', 'iptables', 'tproxy-port', 'redir-port', 'tun', 'interface-name', 'routing-mark'];
const TAILNET = ['100.64.0.0/10', 'fd7a:115c:a1e0::/48'];
// 已停止服务的 GitHub 镜像 → 可用的镜像
const DEAD_MIRROR = /^https:\/\/ghfast\.top\//;
const MIRROR = 'https://gh-proxy.com/';

// 规则的出站：末尾可能跟着 no-resolve、src 选项；逻辑规则里的逗号都在括号内，不影响从末尾数
function retarget(rule, names) {
  if (typeof rule !== 'string') return rule;
  const parts = rule.split(',');
  let index = parts.length - 1;
  while (index > 0 && ['no-resolve', 'src'].includes(parts[index].trim())) index -= 1;
  if (index > 0 && names.includes(parts[index].trim())) parts[index] = 'DIRECT';
  return parts.join(',');
}

function dropTailscale(config) {
  const names = config.proxies.filter((item) => item && item.type === 'tailscale').map((item) => item.name);
  if (!names.length) return;
  if (KEEP_TAILSCALE) {
    for (const item of config.proxies) if (item && item.type === 'tailscale') delete item.hostname;
    return;
  }
  config.proxies = config.proxies.filter((item) => !item || item.type !== 'tailscale');
  for (const group of config['proxy-groups'] || []) {
    if (!group || !Array.isArray(group.proxies)) continue;
    const had = group.proxies.length;
    group.proxies = group.proxies.filter((name) => !names.includes(name));
    // 组里只有 Tailscale 时留一个直连，空的策略组会让内核启动失败
    if (had && !group.proxies.length && !(group.use || []).length) group.proxies = ['DIRECT'];
  }
  if (Array.isArray(config.rules)) config.rules = config.rules.map((rule) => retarget(rule, names));
  for (const [key, list] of Object.entries(config['sub-rules'] || {})) {
    if (Array.isArray(list)) config['sub-rules'][key] = list.map((rule) => retarget(rule, names));
  }
  config.tun = { 'route-exclude-address': TAILNET };
}

function main(config) {
  if (!config || typeof config !== 'object') return config;

  if (Array.isArray(config.listeners)) {
    config.listeners = config.listeners.filter((item) => !item || !PLATFORM_LISTENERS.includes(item.type));
    if (!config.listeners.length) delete config.listeners;
  }
  for (const key of PLATFORM_KEYS) delete config[key];
  if (Array.isArray(config.proxies)) dropTailscale(config);

  for (const item of Object.values(config['rule-providers'] || {})) {
    if (item && typeof item.url === 'string') item.url = item.url.replace(DEAD_MIRROR, MIRROR);
  }

  // 路由器要给下联设备解析域名才监听所有网卡；电脑上只留本机，避免把 DNS 开放给局域网
  if (config.dns && typeof config.dns.listen === 'string') {
    config.dns.listen = config.dns.listen.replace(/^(0\.0\.0\.0|\[::\]|\*)?:(\d+)$/, '127.0.0.1:$2');
  }
  return config;
}
`
