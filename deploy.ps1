<#
Publie le site sur https://melayu.intarynx.com (/opt/www/melayu_intarynx_com sur le serveur).

    .\deploy.ps1 -List       construit, teste et compte ce qui serait publié, sans contacter le serveur
    .\deploy.ps1 -Install    une seule fois : certificat et configuration nginx (l'entrée DNS doit exister)
    .\deploy.ps1 -DryRun     dit ce qui changerait sur le serveur, n'envoie rien
    .\deploy.ps1             publie, puis vérifie le site en ligne
    .\deploy.ps1 -Rollback   remet la version précédente

Tout doit être dans un commit : ce qui est en ligne est toujours une version du dépôt.
La nouvelle version est préparée et contrôlée à côté du dossier en ligne, puis échangée avec lui.
La précédente reste dans /opt/www/melayu_intarynx_com.old.

L'accès au serveur est dans deploy.config.ps1, à côté de ce script et jamais dans git :
    $SSH_USER = '...'; $SSH_HOST = '...'; $SSH_KEY = '...'
#>
param([switch]$List, [switch]$Install, [switch]$DryRun, [switch]$Rollback)
$ErrorActionPreference = 'Stop'

$site      = $PSScriptRoot
$domain    = 'melayu.intarynx.com'
$url       = "https://$domain"
$remoteDir = '/opt/www/melayu_intarynx_com'
$config    = Join-Path $site 'deploy.config.ps1'
if (-not (Test-Path $config)) { throw 'deploy.config.ps1 manque : voir le début de ce script.' }
. $config
$target     = "$SSH_USER@$SSH_HOST"
$sshOptions = @('-i', $SSH_KEY, '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15')

# Seul ce qui est nommé ici est publié : un nouveau fichier de travail ne part jamais en ligne par erreur.
$folders    = 'assets', 'audio', 'contes', 'data', 'dialogues', 'en', 'fonts', 'grammaire', 'mot', 'textes', 'vendor'
$extensions = '.html', '.css', '.js', '.svg', '.png', '.xml', '.txt', '.webmanifest'
$private    = 'data/audio-list.json', 'audio/index.json'

function Invoke-Remote([string]$Command) {
    $output = & ssh @sshOptions $target $Command
    if ($LASTEXITCODE -ne 0) { throw "Le serveur a refusé : $Command" }
    return $output
}

function Send-File([string]$Path, [string]$RemotePath) {
    & scp -q @sshOptions $Path "${target}:$RemotePath"
    if ($LASTEXITCODE -ne 0) { throw "Envoi impossible : $Path" }
}

function Get-RemoteHashes([string]$Folder) {
    $hashes = @{}
    foreach ($line in (Invoke-Remote "if [ -d $Folder ]; then cd $Folder && find . -type f -exec sha256sum {} +; fi")) {
        if ($line -match '^([0-9a-f]{64})  \./(.+)$') { $hashes[$Matches[2]] = $Matches[1] }
    }
    return $hashes
}

function Assert-Committed {
    $pending = & git -C $site status --porcelain
    if ($LASTEXITCODE -ne 0) { throw 'git ne répond pas.' }
    if (-not $pending) { return }
    Write-Host ($pending -join "`n")
    if (-not $DryRun -and -not $List) { throw 'Ces changements doivent d''abord être dans un commit.' }
    Write-Host 'Pas encore dans un commit : la publication s''arrêterait ici.' -ForegroundColor Yellow
}

if ($Rollback) {
    Invoke-Remote "test -d $remoteDir.old && rm -rf $remoteDir.back && mv $remoteDir $remoteDir.back && mv $remoteDir.old $remoteDir && mv $remoteDir.back $remoteDir.old" | Out-Null
    Write-Host 'La version précédente est de nouveau en ligne. Relancer -Rollback pour annuler.' -ForegroundColor Green
    return
}

if ($Install) {
    try { [void][Net.Dns]::GetHostAddresses($domain) }
    catch { throw "$domain n'existe pas encore dans le DNS : créer l'entrée dans Cloudflare d'abord." }
    Assert-Committed
    $id = [Guid]::NewGuid().ToString('N')
    $sent = @()
    try {
        foreach ($file in 'install.sh', 'nginx_melayu_intarynx_com.conf') {
            # Fins de ligne Unix et pas de BOM, quoi que git ait écrit sous Windows.
            $copy = Join-Path $env:TEMP "melayu_${id}_$file"
            $text = [IO.File]::ReadAllText((Join-Path $site "deploy\$file"), [Text.Encoding]::UTF8).Replace("`r`n", "`n")
            [IO.File]::WriteAllText($copy, $text, (New-Object Text.UTF8Encoding $false))
            $sent += $copy
            Send-File $copy "/tmp/melayu_${id}_$file"
        }
        # Sans passer par Invoke-Remote : le détail doit s'afficher même en cas d'échec.
        & ssh @sshOptions $target "bash /tmp/melayu_${id}_install.sh /tmp/melayu_${id}_nginx_melayu_intarynx_com.conf"
        if ($LASTEXITCODE -ne 0) { throw 'L''installation a échoué, voir ci-dessus. La configuration nginx précédente a été remise.' }
    } finally {
        if ($sent) { Remove-Item $sent -Force -ErrorAction SilentlyContinue }
        & ssh @sshOptions $target "rm -f /tmp/melayu_${id}_*"
    }
    Write-Host 'Installé. Le site répond 404 jusqu''à la première publication : .\deploy.ps1' -ForegroundColor Green
    return
}

# --- Quoi publier ------------------------------------------------------------

& node (Join-Path $site 'scripts\build.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Le site n''a pas pu être construit.' }
$results = & node --test (Join-Path $site 'tests\content.test.mjs') (Join-Path $site 'tests\logic.test.mjs') (Join-Path $site 'tests\pwa.test.mjs')
if ($LASTEXITCODE -ne 0) { Write-Host ($results -join "`n"); throw 'Des tests échouent : rien n''est publié.' }
if (-not (Get-Content (Join-Path $site 'index.html') -Raw).Contains("<link rel=`"canonical`" href=`"$url/`">")) {
    throw "Les pages ne portent pas l'adresse $url : vérifier site.config.json."
}
Assert-Committed

$local = @{}
$files = @(Get-ChildItem $site -File | Where-Object { $extensions -contains $_.Extension })
$files += Get-ChildItem ($folders | ForEach-Object { Join-Path $site $_ }) -Recurse -File
foreach ($file in $files) {
    $name = $file.FullName.Substring($site.Length + 1).Replace('\', '/')
    if ($private -notcontains $name) { $local[$name] = (Get-FileHash $file.FullName -Algorithm SHA256).Hash.ToLower() }
}
$size = ($files | Measure-Object Length -Sum).Sum / 1MB
Write-Host ('{0} fichiers à publier, {1:N1} Mo.' -f $local.Count, $size)
if ($List) {
    $local.Keys | Group-Object { if ($_.Contains('/')) { $_.Split('/')[0] + '/' } else { $_ } } | Sort-Object Name |
        ForEach-Object { Write-Host ('  {0,5}  {1}' -f $_.Count, $_.Name) }
    return
}

$remote  = Get-RemoteHashes $remoteDir
$changed = @($local.Keys | Where-Object { $remote[$_] -ne $local[$_] } | Sort-Object)
$extra   = @($remote.Keys | Where-Object { -not $local.ContainsKey($_) } | Sort-Object)
Write-Host "$($changed.Count) fichier(s) à envoyer, $($extra.Count) à retirer."
$changed | Select-Object -First 20 | ForEach-Object { Write-Host "  + $_" }
if ($changed.Count -gt 20) { Write-Host "  + ... et $($changed.Count - 20) autres" }
$extra | ForEach-Object { Write-Host "  - $_" -ForegroundColor Yellow }
if (-not $changed.Count -and -not $extra.Count) { Write-Host 'Le site est déjà à jour.' -ForegroundColor Green; return }
if ($DryRun) { Write-Host 'Rien n''a été envoyé.' -ForegroundColor Yellow; return }

# --- Envoyer, contrôler, échanger --------------------------------------------

$id      = "melayu_$([Guid]::NewGuid().ToString('N'))"
$archive = Join-Path $env:TEMP "$id.tgz"
$names   = Join-Path $env:TEMP "$id.txt"
$new     = "$remoteDir.new"
$utf8    = New-Object Text.UTF8Encoding $false
try {
    # Copie de la version en ligne (vide la première fois), à laquelle on applique les changements.
    Invoke-Remote "set -e; rm -rf $new; if [ -d $remoteDir ]; then cp -a $remoteDir $new; else mkdir $new; fi" | Out-Null
    if ($extra.Count) {
        [IO.File]::WriteAllText($names, ($extra -join "`n") + "`n", $utf8)
        Send-File $names "/tmp/$id.txt"
        Invoke-Remote "cd $new && xargs -d '\n' -a /tmp/$id.txt rm -f -- && find . -mindepth 1 -type d -empty -delete" | Out-Null
    }
    if ($changed.Count) {
        [IO.File]::WriteAllText($names, ($changed -join "`n") + "`n", $utf8)
        # Le tar de Windows, quel que soit le premier du PATH.
        & "$env:SystemRoot\System32\tar.exe" -czf $archive -C $site -T $names
        if ($LASTEXITCODE -ne 0) { throw 'L''archive n''a pas pu être faite.' }
        Send-File $archive "/tmp/$id.tgz"
        Invoke-Remote "tar -xzf /tmp/$id.tgz -C $new --no-same-owner" | Out-Null
    }
    Invoke-Remote "set -e; chown -R root:root $new; find $new -type d -exec chmod 755 {} +; find $new -type f -exec chmod 644 {} +" | Out-Null

    $ready = Get-RemoteHashes $new
    $wrong = @($local.Keys | Where-Object { $ready[$_] -ne $local[$_] })
    if ($wrong.Count -or $ready.Count -ne $local.Count) { throw "La copie envoyée n'est pas identique ($($wrong.Count) fichier(s)) : le site en ligne n'a pas été touché." }

    Invoke-Remote "set -e; if [ -d $remoteDir ]; then rm -rf $remoteDir.old; mv $remoteDir $remoteDir.old; fi; mv $new $remoteDir" | Out-Null
} finally {
    Remove-Item $archive, $names -Force -ErrorAction SilentlyContinue
    & ssh @sshOptions $target "rm -f /tmp/$id.tgz /tmp/$id.txt"
}

# --- Le site en ligne --------------------------------------------------------

Write-Host 'Publié. Vérification du site en ligne...'
$failed = 0
$client = New-Object Net.WebClient
$version = [regex]::Match((Get-Content (Join-Path $site 'sw.js') -Raw), "VERSION = '([0-9a-f]+)'").Groups[1].Value
$checks = @(
    @('', "?v=$version"), @('app.html', "?v=$version"), @('quiz.html', "?v=$version"), @('lessons.html', "?v=$version"), @('sons.html', "?v=$version"),
    @('mot/makan.html', "?v=$version"), @('textes/', "?v=$version"), @('contes/', "?v=$version"), @('dialogues/', "?v=$version"), @('grammaire/', "?v=$version"),
    @('sw.js', $version), @('site.webmanifest', 'bahasa melayu'), @('sitemap.xml', "$url/"), @('robots.txt', "$url/sitemap.xml"), @('data/words.json', 'makan')
)
foreach ($check in $checks) {
    # La requête empêche Cloudflare de répondre avec une ancienne copie.
    try { $ok = [Text.Encoding]::UTF8.GetString($client.DownloadData("$url/$($check[0])?deploy=$([DateTime]::UtcNow.Ticks)")).Contains($check[1]) }
    catch { $ok = $false }
    if ($ok) { Write-Host "  ok      /$($check[0])" } else { Write-Host "  ÉCHEC   /$($check[0])" -ForegroundColor Red; $failed++ }
}
$sound = @($local.Keys | Where-Object { $_ -like 'audio/*.mp3' } | Sort-Object)[0]
try { $ok = $client.DownloadData("$url/$sound").Length -eq (Get-Item (Join-Path $site $sound)).Length } catch { $ok = $false }
if ($ok) { Write-Host "  ok      /$sound" } else { Write-Host "  ÉCHEC   /$sound" -ForegroundColor Red; $failed++ }
if ($failed) { throw "$failed adresse(s) ne répondent pas comme prévu. Pour revenir en arrière : -Rollback" }
Write-Host "$url est à jour." -ForegroundColor Green
