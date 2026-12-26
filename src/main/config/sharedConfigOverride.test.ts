import { runInNewContext } from 'vm'
import { describe, expect, it } from 'vitest'
import { SHARED_CONFIG_SCRIPT } from './sharedConfigOverride'

type Config = Record<string, unknown>

const run = (config: Config): Config =>
  JSON.parse(
    JSON.stringify(
      runInNewContext(`${SHARED_CONFIG_SCRIPT}\nmain(config)`, { config: structuredClone(config) })
    )
  )

describe('shared config override', () => {
  it('removes device settings and keeps the shared parts', () => {
    const shared = {
      proxies: [{ name: 'a', type: 'ss' }],
      'proxy-groups': [{ name: 'g', type: 'smart', proxies: ['a'] }],
      rules: ['MATCH,g']
    }
    expect(
      run({
        ...shared,
        listeners: [{ name: 'e', type: 'ebpf' }],
        'tproxy-port': 7894,
        'interface-name': 'br-lan',
        dns: { listen: '0.0.0.0:1053' }
      })
    ).toEqual({ ...shared, dns: { listen: '127.0.0.1:1053' } })
  })

  it('leaves an ordinary subscription unchanged', () => {
    const config = {
      'mixed-port': 7890,
      proxies: [{ name: 'a', type: 'ss' }],
      rules: ['MATCH,a'],
      dns: { listen: '127.0.0.1:53' }
    }
    expect(run(config)).toEqual(config)
  })
})
