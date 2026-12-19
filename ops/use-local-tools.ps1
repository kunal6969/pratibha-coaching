# Load the rehearsal tools only in this PowerShell window.
$coachingTools = Join-Path $env:LOCALAPPDATA 'PratibhaCoaching\tools'
$coachingNode = Join-Path $coachingTools 'node-v24.14.0-win-x64'
$coachingFFmpeg = Join-Path $coachingTools 'npm-media\node_modules\@ffmpeg-installer\win32-x64'
$coachingProbe = Join-Path $coachingTools 'npm-media\node_modules\@ffprobe-installer\win32-x64'
if (Test-Path -LiteralPath (Join-Path $coachingNode 'npm.cmd')) {
    $env:Path = $coachingNode + ';' + $env:Path
}
foreach ($toolDirectory in @($coachingFFmpeg, $coachingProbe)) {
    if (Test-Path -LiteralPath $toolDirectory -PathType Container) {
        $env:Path += ';' + $toolDirectory
    }
}
node --version
npm.cmd --version
Get-Command -Name ffmpeg,ffprobe -ErrorAction Stop | Select-Object -Property Name,Source
