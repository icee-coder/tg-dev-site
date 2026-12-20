$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$headers = @{ 'User-Agent' = 'PortfolioConceptStudio/1.0 (educational design concept)' }
$credits = @()
function Get-CommonsImage($file, $destination) {
    try {
        $encoded = [uri]::EscapeDataString("File:$file")
        $url = "https://commons.wikimedia.org/w/api.php?action=query&titles=$encoded&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=1400&format=json"
        $result = Invoke-RestMethod -Uri $url -Headers $headers -TimeoutSec 30
        $page = $result.query.pages.PSObject.Properties.Value | Select-Object -First 1
        $info = $page.imageinfo[0]
        if (!$info) { throw 'No image information' }
        $license = $info.extmetadata.LicenseShortName.value
        if ($license -notmatch 'Public domain|CC BY|CC0|GFDL') { throw "Unverified license $license" }
        $source = if ($info.thumburl) { $info.thumburl } else { $info.url }
        Invoke-WebRequest -UseBasicParsing -Uri $source -Headers $headers -OutFile (Join-Path $root $destination) -TimeoutSec 60
        $script:credits += [pscustomobject]@{file=$destination; title=$file; author=($info.extmetadata.Artist.value -replace '<[^>]+>',''); license=$license; source=$info.descriptionurl}
        Write-Output "OK $destination $license"
    } catch { Write-Output "FAIL $file $($_.Exception.Message)" }
}
Get-CommonsImage 'Gustave Caillebotte - Paris Street; Rainy Day - Google Art Project.jpg' 'museum/paris.jpg'
Get-CommonsImage 'Georges Seurat - A Sunday on La Grande Jatte -- 1884 - Google Art Project.jpg' 'museum/sunday.jpg'
Get-CommonsImage 'The Mirrorcube, Treehotel in Harads, Sweden 1 - Jan 3, 2019.jpg' 'hotel/mirror.jpg'
Get-CommonsImage 'The Mirrorcube, Treehotel in Harads, Sweden 2 - Jan 3, 2019.jpg' 'hotel/mirror-detail.jpg'
Get-CommonsImage 'The cabin (treehotel).jpg' 'hotel/cabin.jpg'
Get-CommonsImage 'The UFO, Treehotel in Harads, Sweden - Jan 3, 2019.jpg' 'hotel/ufo.jpg'
Get-CommonsImage 'The Blue Cone.jpg' 'hotel/blue.jpg'
foreach ($slug in @('timemore-chestnut-c3-jet-black','timemore-chestnut-c3s-jet-black','timemore-manual-coffee-grinder-chestnut-s3','timemore-manual-coffee-grinder-chestnut-nano-3-black')) {
    try {
        $p = Invoke-RestMethod "https://www.timemore.com/products/$slug.js" -TimeoutSec 25
        $img = $p.images[0]
        if ($img.StartsWith('//')) { $img = "https:$img" }
        $dest = "coffee/$slug.jpg"
        Invoke-WebRequest -UseBasicParsing $img -OutFile (Join-Path $root $dest) -TimeoutSec 45
        $script:credits += [pscustomobject]@{file=$dest; title=$p.title; author='TIMEMORE'; license='Brand product image, concept reference'; source="https://www.timemore.com/products/$slug"}
        Write-Output "OK $dest"
    } catch { Write-Output "FAIL $slug $($_.Exception.Message)" }
}
$credits | ConvertTo-Json -Depth 4 | Set-Content -Encoding utf8 (Join-Path $root 'image-credits.json')
