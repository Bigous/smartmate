export default `
param(
  [Parameter(Mandatory=$true)][string]$InputPath,
  [Parameter(Mandatory=$true)][string]$OutputPath,
  [ValidateRange(1, 10000)][int]$Page,
  [ValidateRange(350, 2200)][int]$Width
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Storage.StorageFile, Windows.Storage, ContentType=WindowsRuntime]
[void][Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType=WindowsRuntime]
[void][Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType=WindowsRuntime]
[void][Windows.Data.Pdf.PdfPageRenderOptions, Windows.Data.Pdf, ContentType=WindowsRuntime]
$methods = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1
}
$generic = $methods | Where-Object { $_.IsGenericMethodDefinition -and $_.GetParameters()[0].ParameterType.Name.StartsWith('IAsyncOperation') } | Select-Object -First 1
$action = $methods | Where-Object { !$_.IsGenericMethodDefinition -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' } | Select-Object -First 1
function Await-Result($Operation, [Type]$Type) {
  $task = $generic.MakeGenericMethod($Type).Invoke($null, @($Operation))
  return $task.GetAwaiter().GetResult()
}
$file = Await-Result ([Windows.Storage.StorageFile]::GetFileFromPathAsync($InputPath)) ([Windows.Storage.StorageFile])
$document = Await-Result ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($file)) ([Windows.Data.Pdf.PdfDocument])
if ($Page -gt $document.PageCount) { throw 'Requested page is outside this PDF.' }
$pdfPage = $document.GetPage($Page - 1)
$stream = [Windows.Storage.Streams.InMemoryRandomAccessStream]::new()
try {
  $options = [Windows.Data.Pdf.PdfPageRenderOptions]::new()
  $options.DestinationWidth = [uint32]$Width
  $options.DestinationHeight = [uint32][Math]::Max(1, [Math]::Min(3000, [Math]::Round($Width * $pdfPage.Size.Height / $pdfPage.Size.Width)))
  $options.BitmapEncoderId = [Windows.Graphics.Imaging.BitmapEncoder, Windows.Graphics.Imaging, ContentType=WindowsRuntime]::PngEncoderId
  $render = $action.Invoke($null, @($pdfPage.RenderToStreamAsync($stream, $options)))
  [void]$render.GetAwaiter().GetResult()
  [void]$stream.Seek(0)
  $inputStream = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream)
  $output = [System.IO.File]::Open($OutputPath, [System.IO.FileMode]::CreateNew)
  try { $inputStream.CopyTo($output) } finally { $output.Dispose(); $inputStream.Dispose() }
  Write-Output $document.PageCount
} finally { $pdfPage.Dispose(); $stream.Dispose() }
`;
