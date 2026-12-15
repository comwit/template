import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { rmSync } from 'node:fs'
const root = fileURLToPath(new URL('../../../../', import.meta.url))
const remote = execFileSync('git', ['remote', '-v'], { cwd: root, encoding: 'utf8' })
if (/comwit[/:]template(?:-shop)?(?:\.git)?(?:\s|$)/.test(remote)) throw new Error('Do not remove skills from the maintained template')
execFileSync('pnpm', ['run', 'validate'], { cwd: root, stdio: 'inherit' })
for (const directory of ['.agents/skills/app-setup', '.claude/skills/app-setup']) rmSync(join(root, directory), { recursive: true, force: true })
