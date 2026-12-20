$ErrorActionPreference='Stop'
$root=$PSScriptRoot
$headers=@{'User-Agent'='PortfolioConceptStudio/1.0 (design portfolio)'}
$credits=@(Get-Content (Join-Path $root 'image-credits.json') -Raw | ConvertFrom-Json)
$files=@(
 @('Van Gogh - The Bedroom, 1889 Chicago.jpg','museum/bedroom.jpg'),
 @('Claude Monet - Water Lilies - 1933.1157 - Art Institute of Chicago.jpg','museum/lilies.jpg'),
 @('Pierre-Auguste Renoir - Two Sisters (On the Terrace) - 1933.455 - Art Institute of Chicago.jpg','museum/sisters.jpg'),
 @('The Blue Cone.jpg','hotel/blue.jpg')
)
foreach($entry in $files){
 try{
  Start-Sleep -Seconds 2
  $encoded=[uri]::EscapeDataString("File:$($entry[0])")
  $r=Invoke-RestMethod "https://commons.wikimedia.org/w/api.php?action=query&titles=$encoded&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=1400&format=json" -Headers $headers -TimeoutSec 30
  $p=$r.query.pages.PSObject.Properties.Value|Select-Object -First 1
  $i=$p.imageinfo[0]; $license=$i.extmetadata.LicenseShortName.value
  if(!$i -or $license -notmatch 'Public domain|CC BY|CC0|GFDL'){throw 'License unavailable'}
  $url=if($i.thumburl){$i.thumburl}else{$i.url}
  Invoke-WebRequest -UseBasicParsing $url -Headers $headers -OutFile (Join-Path $root $entry[1]) -TimeoutSec 60
  $credits+= [pscustomobject]@{file=$entry[1];title=$entry[0];author=($i.extmetadata.Artist.value -replace '<[^>]+>','');license=$license;source=$i.descriptionurl}
  Write-Output "OK $($entry[1])"
 }catch{Write-Output "FAIL $($entry[0]) $($_.Exception.Message)"}
}
$credits|ConvertTo-Json -Depth 5|Set-Content -Encoding utf8 (Join-Path $root 'image-credits.json')
