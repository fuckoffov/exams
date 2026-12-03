import { spawn } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, sep } from 'node:path'

const codeLimit = 64 * 1024
const bodyLimit = 512 * 1024
const outputLimit = 64 * 1024
const buildTimeout = 35_000
const consoleTimeout = 10_000
const wpfTimeout = 300_000

const nugetConfig = '<?xml version="1.0" encoding="utf-8"?><configuration><packageSources><clear /></packageSources></configuration>'
const wpfStartup = `<Application x:Class="ExamCodeLab.App"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             StartupUri="MainWindow.xaml" />`
const consoleEncoding = `using System.Runtime.CompilerServices;
internal static class ExamCodeConsoleEncoding
{
    [ModuleInitializer]
    internal static void SetEncoding()
    {
        System.Console.InputEncoding = System.Text.Encoding.UTF8;
        System.Console.OutputEncoding = System.Text.Encoding.UTF8;
    }
}`

function projectFile(mode) {
  const wpf = mode === 'wpf'
  return `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>${wpf ? 'net10.0-windows' : 'net10.0'}</TargetFramework>
    <OutputType>${wpf ? 'WinExe' : 'Exe'}</OutputType>
    <UseWPF>${wpf}</UseWPF>
    <UseAppHost>${wpf}</UseAppHost>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
    <NuGetAudit>false</NuGetAudit>
    <RootNamespace>ExamCodeLab</RootNamespace>
  </PropertyGroup>
</Project>`
}

function validate(request) {
  const sizeOk = (value) => typeof value === 'string' && Buffer.byteLength(value) <= codeLimit
  const required = (value) => sizeOk(value) && value.trim().length > 0
  if (request?.mode === 'console' && required(request.code) && sizeOk(request.input)) {
    return { mode: 'console', code: request.code, input: request.input }
  }
  if (request?.mode === 'wpf' && required(request.xaml) && required(request.codeBehind)) {
    return { mode: 'wpf', xaml: request.xaml, codeBehind: request.codeBehind }
  }
}

async function body(req) {
  const chunks = []
  let length = 0
  for await (const chunk of req) {
    length += chunk.length
    if (length > bodyLimit) throw new Error('Слишком большой запрос.')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function reply(res, status, value) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(JSON.stringify(value))
}

function terminate(process) {
  if (!process?.pid || process.exitCode !== null || process.signalCode !== null) return
  const killer = spawn('taskkill.exe', ['/PID', String(process.pid), '/T', '/F'], {
    windowsHide: true,
    stdio: 'ignore',
  })
  killer.once('error', () => process.kill())
  killer.once('close', (code) => {
    if (code !== 0 && process.exitCode === null && process.signalCode === null) process.kill()
  })
}

function watchProcess(job, command, args, options) {
  const { dir, timeout, input, visible = false, channel, onSpawn } = options
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd: dir,
      windowsHide: !visible,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: {
        ...process.env,
        DOTNET_CLI_UI_LANGUAGE: 'en-US',
        DOTNET_CLI_TELEMETRY_OPTOUT: '1',
        DOTNET_NOLOGO: '1',
        MSBUILDDISABLENODEREUSE: '1',
      },
    })
    job.child = child
    let spawnError = ''
    child.once('error', (error) => { spawnError = error.message })
    child.once('spawn', () => {
      if (job.stopReason) terminate(child)
      else onSpawn?.()
    })

    const collect = (chunk) => {
      const current = job.state[channel]
      const text = chunk.replaceAll(dir + sep, '')
      const remaining = outputLimit - current.length
      if (remaining > 0) job.state[channel] = current + text.slice(0, remaining)
      if (text.length > remaining) job.state.truncated = true
    }
    child.stdout.setEncoding('utf8').on('data', collect)
    child.stderr.setEncoding('utf8').on('data', collect)
    child.stdin.on('error', () => {})
    child.stdin.end(input)
    const timer = setTimeout(() => {
      job.stopReason ??= 'timed-out'
      terminate(child)
    }, timeout)
    child.once('close', (exitCode) => {
      clearTimeout(timer)
      job.child = null
      resolve({ exitCode, spawnError })
    })
  })
}

async function run(job, request) {
  const state = job.state
  let dir
  try {
    dir = await mkdtemp(join(tmpdir(), 'examcode-csharp-'))
    const wpf = request.mode === 'wpf'
    const files = {
      'Lab.csproj': projectFile(request.mode),
      'NuGet.Config': nugetConfig,
      ...(wpf ? {
        'App.xaml': wpfStartup,
        'MainWindow.xaml': request.xaml,
        'MainWindow.xaml.cs': request.codeBehind,
      } : {
        'Program.cs': request.code,
        'ConsoleEncoding.cs': consoleEncoding,
      }),
    }
    await Promise.all(Object.entries(files).map(([name, text]) => writeFile(join(dir, name), text, 'utf8')))
    if (job.stopReason) return

    const built = await watchProcess(job, 'dotnet', [
      'build', 'Lab.csproj', '--nologo', '--disable-build-servers', '--verbosity', 'quiet', '--output', 'out',
    ], { dir, timeout: buildTimeout, channel: 'diagnostics' })
    if (job.stopReason) return
    if (built.spawnError) throw new Error('Не удалось запустить .NET SDK: ' + built.spawnError)
    if (built.exitCode !== 0) {
      state.phase = 'build-error'
      return
    }

    const output = join(dir, 'out')
    const execution = await watchProcess(job, wpf ? join(output, 'Lab.exe') : 'dotnet',
      wpf ? [] : [join(output, 'Lab.dll')], {
        dir: output,
        input: wpf ? '' : request.input,
        timeout: wpf ? wpfTimeout : consoleTimeout,
        visible: wpf,
        channel: 'output',
        onSpawn: () => { state.phase = 'running' },
      })
    if (job.stopReason) return
    if (execution.spawnError) throw new Error('Не удалось запустить программу: ' + execution.spawnError)
    state.exitCode = execution.exitCode
    state.phase = execution.exitCode === 0 ? 'succeeded' : 'runtime-error'
  } catch (error) {
    state.phase = 'runner-error'
    state.message = error.message
  } finally {
    if (job.stopReason) state.phase = job.stopReason
    if (dir) await rm(dir, { recursive: true, force: true, maxRetries: 4, retryDelay: 100 }).catch(() => {})
  }
}

export function createRunnerMiddleware(prefix, origin) {
  const configuredHost = new URL(origin).host
  const token = randomBytes(32).toString('hex')
  const available = process.platform === 'win32'
  let latest = null
  let active = null

  function stop() {
    if (!active) return
    active.stopReason ??= 'stopped'
    terminate(active.child)
  }

  async function handle(req, res, next) {
    const url = req.url ?? ''
    if (!url.startsWith(prefix)) return next()
    if (req.headers.host !== configuredHost ||
        (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) {
      return reply(res, 403, { error: 'Доступ разрешён из локального ExamCode.' })
    }

    const action = url.slice(prefix.length)
    if (req.method === 'GET' && action === 'status') {
      return reply(res, 200, { available, token, run: latest?.state ?? null })
    }
    if (req.method !== 'POST' || (action !== 'run' && action !== 'stop')) {
      return reply(res, 404, { error: 'Запрос не найден.' })
    }
    if (req.headers.origin !== origin || req.headers['x-examcode-runner'] !== token ||
        req.headers['content-type']?.split(';')[0] !== 'application/json') {
      return reply(res, 403, { error: 'Запрос запуска отклонён.' })
    }
    if (!available) return reply(res, 503, { error: 'Для этой лаборатории нужен Windows.' })

    let payload
    try {
      payload = await body(req)
    } catch {
      return reply(res, 400, { error: 'Некорректный запрос или слишком большой файл.' })
    }

    if (action === 'stop') {
      if (active && payload?.id === active.state.id) stop()
      return reply(res, 200, { run: latest?.state ?? null })
    }
    if (active) return reply(res, 409, { error: 'Дождись завершения текущего запуска или останови его.' })
    const request = validate(payload)
    if (!request) return reply(res, 400, { error: 'Заполни код. Максимальный размер каждого поля 64 КБ.' })

    const job = {
      child: null,
      stopReason: null,
      state: {
        id: randomUUID(), mode: request.mode, phase: 'compiling',
        diagnostics: '', output: '', message: '', exitCode: null, truncated: false,
      },
    }
    active = latest = job
    reply(res, 202, { run: job.state })
    void run(job, request).finally(() => { active = null })
  }

  return { handle, stop }
}
