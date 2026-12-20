<#
.SYNOPSIS
    Checks all portfolio projects against their source repositories (local or GitHub)
    to see which ones have new commits since their last portfolio sync.

.DESCRIPTION
    Reads frontmatter from content/projects/*/project.md:
      - repoUrl: GitHub repository URL (already used by portfolio)
      - localPath: (optional) Local filesystem path to the repo
      - lastSyncedCommit: (optional) Short commit hash of the last synced state
#>

param(
    [string]$ProjectsDir = (Join-Path $PSScriptRoot "..\content\projects")
)

$ErrorActionPreference = "SilentlyContinue"

if (-not (Test-Path $ProjectsDir)) {
    Write-Host "Projects directory not found: $ProjectsDir" -ForegroundColor Red
    exit 1
}

function Get-FrontmatterValue {
    param([string[]]$Lines, [string]$Key)
    foreach ($line in $Lines) {
        if ($line -match "^${Key}:\s*[`"']?([^`"'\r\n]+)[`"']?\s*$") {
            return $Matches[1].Trim()
        }
    }
    return $null
}

$projectFiles = Get-ChildItem -Path $ProjectsDir -Directory | ForEach-Object {
    $md = Join-Path $_.FullName "project.md"
    if (Test-Path $md) { $md }
}

$results = @()

foreach ($file in $projectFiles) {
    $slug = Split-Path (Split-Path $file -Parent) -Leaf
    $lines = Get-Content $file -TotalCount 40

    $title = Get-FrontmatterValue $lines "shortTitle"
    if (-not $title) { $title = Get-FrontmatterValue $lines "title" }
    $repoUrl = Get-FrontmatterValue $lines "repoUrl"
    $localPath = Get-FrontmatterValue $lines "localPath"
    $lastSynced = Get-FrontmatterValue $lines "lastSyncedCommit"

    $latestCommit = $null
    $sourceType = "Standalone"
    $status = "Standalone (no repo)"

    if ($localPath -and (Test-Path $localPath)) {
        $sourceType = "Local"
        $latestCommit = (git -C $localPath rev-parse --short HEAD 2>$null)
    } elseif ($repoUrl -and $repoUrl -match "^https?://") {
        $sourceType = "GitHub"
        $lsOut = (git ls-remote $repoUrl HEAD 2>$null)
        if ($lsOut -match "^([0-9a-f]{7})") {
            $latestCommit = $Matches[1]
        }
    }

    if ($latestCommit) {
        if (-not $lastSynced) {
            $status = "Untracked (latest: $latestCommit)"
        } elseif ($latestCommit -eq $lastSynced) {
            $status = "Up to date ($latestCommit)"
        } else {
            $status = "New commits ($lastSynced -> $latestCommit)"
        }
    } elseif ($sourceType -ne "Standalone") {
        $status = "Unreachable ($sourceType)"
    }

    $results += [PSCustomObject]@{
        Project = $slug
        Source  = $sourceType
        Status  = $status
    }
}

$results | Format-Table -AutoSize
