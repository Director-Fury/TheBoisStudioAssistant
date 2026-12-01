$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$launcherPath = Join-Path $PSScriptRoot 'start-titanbot.ps1'
$webLauncherPath = Join-Path $PSScriptRoot 'launch-jarvis-web.ps1'
$envPath = Join-Path $projectRoot '.env'
$taskName = 'Jarvis - TBS Startup'
$legacyTaskName = 'TitanBot Startup'

if (-not (Test-Path $envPath)) {
    Copy-Item (Join-Path $projectRoot '.env.example') $envPath
    Write-Host "Created $envPath from .env.example. Add your Discord token and client ID there."
}

$nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
if (-not $nodeCommand) {
    throw 'Install Node.js 18 or later before setting up Jarvis. The local control panel requires Node.js.'
}
$nodeVersion = (& $nodeCommand.Source --version).Trim()
if ($LASTEXITCODE -ne 0 -or $nodeVersion -notmatch '^v?(?<major>\d+)\.') {
    throw 'Could not determine the installed Node.js version. Install Node.js 18 or later, then try again.'
}
if ([int]$Matches.major -lt 18) {
    throw "Node.js 18 or later is required; found $nodeVersion."
}

$environmentText = Get-Content $envPath -Raw
$hasToken = $environmentText -match '(?im)^\s*(DISCORD_TOKEN|TOKEN)\s*=\s*(?!your_discord_bot_token_here\s*$).+'
$hasClientId = $environmentText -match '(?im)^\s*CLIENT_ID\s*=\s*(?!your_discord_client_id_here\s*$).+'
$guildIdsMatch = [regex]::Match($environmentText, '(?im)^\s*GUILD_IDS\s*=\s*(.+)$')
$guildIdsValue = if ($guildIdsMatch.Success) { $guildIdsMatch.Groups[1].Value.Trim().Trim('"').Trim("'") } else { '' }
$guildIds = @($guildIdsValue -split ',' | ForEach-Object { $_.Trim() } | Where-Object { $_ })
$hasGuildIds = $guildIds.Count -ge 2 -and (@($guildIds | Where-Object { $_ -match '^\d{17,20}$' }).Count -eq $guildIds.Count) -and (@($guildIds | Select-Object -Unique).Count -eq $guildIds.Count)
if (-not ($hasToken -and $hasClientId -and $hasGuildIds)) {
    Start-Process -FilePath 'notepad.exe' -ArgumentList ('"{0}"' -f $envPath)
    throw 'Complete DISCORD_TOKEN, CLIENT_ID, and at least two unique GUILD_IDS in the opened .env file, save it, and run Setup Jarvis.bat again.'
}

$dependenciesInstalled = (Test-Path (Join-Path $projectRoot 'node_modules\express\package.json')) -and
    (Test-Path (Join-Path $projectRoot 'node_modules\dotenv\package.json'))
if (-not $dependenciesInstalled) {
    $npmCommand = Get-Command npm.cmd -ErrorAction SilentlyContinue
    if (-not $npmCommand) {
        throw 'npm.cmd was not found. Repair or reinstall Node.js, then run Setup Jarvis.bat again.'
    }

    Write-Host 'Installing Jarvis dependencies...'
    Push-Location $projectRoot
    try {
        & $npmCommand.Source ci --omit=dev --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) {
            throw "Dependency installation failed with exit code $LASTEXITCODE."
        }
    }
    finally {
        Pop-Location
    }
}

$powershellPath = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$action = New-ScheduledTaskAction `
    -Execute $powershellPath `
    -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$launcherPath`""
$trigger = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"
$trigger.Delay = 'PT30S'
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited

Register-ScheduledTask `
    -TaskName $taskName `
    -Action $action `
    -Trigger $trigger `
    -Settings $settings `
    -Principal $principal `
    -Description 'Starts Jarvis - TBS at Windows sign-in, using Docker Compose when available or Node.js otherwise.' `
    -Force | Out-Null

$legacyTask = Get-ScheduledTask -TaskName $legacyTaskName -ErrorAction SilentlyContinue
if ($legacyTask) {
    if ($legacyTask.State -eq 'Running') {
        Stop-ScheduledTask -TaskName $legacyTaskName
    }
    Unregister-ScheduledTask -TaskName $legacyTaskName -Confirm:$false
}

$desktopPath = [Environment]::GetFolderPath('Desktop')
$shortcutPath = Join-Path $desktopPath 'Jarvis - TBS.lnk'
$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = $powershellPath
$shortcut.Arguments = "-NoLogo -NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$webLauncherPath`""
$shortcut.WorkingDirectory = $projectRoot
$shortcut.Description = 'Open the Jarvis - TBS local web control panel.'
$shortcut.IconLocation = "$env:SystemRoot\System32\shell32.dll,44"
$shortcut.Save()

Start-ScheduledTask -TaskName $taskName
Write-Host "Installed '$taskName' and created the Jarvis - TBS desktop shortcut."